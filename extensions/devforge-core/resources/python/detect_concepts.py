import ast
import json
import re
import tokenize
from io import StringIO
import sys

SQL_IN_STRING = re.compile(
    r"\b(SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE|PRAGMA)\b",
    re.IGNORECASE,
)


DATABASE_TOP_LEVEL_MODULES = {
    "sqlite3",
    "psycopg",
    "psycopg2",
    "pymongo",
    "sqlalchemy",
    "asyncpg",
    "aiosqlite",
    "redis",
}

DATABASE_MODULE_PREFIXES = (
    "sqlalchemy.",
    "psycopg.",
    "psycopg2.",
    "pymongo.",
    "redis.",
    "mysql.connector",
)


def is_database_module(name):
    if not name:
        return False
    if name in DATABASE_TOP_LEVEL_MODULES:
        return True
    for prefix in DATABASE_MODULE_PREFIXES:
        if name == prefix.rstrip(".") or name.startswith(prefix):
            return True
    return False


def first_arg_sql_literal(call_node):
    if not call_node.args:
        return False
    arg0 = call_node.args[0]
    if isinstance(arg0, ast.Constant) and isinstance(arg0.value, str):
        return bool(SQL_IN_STRING.search(arg0.value))
    return False


class ConceptVisitor(ast.NodeVisitor):
    def __init__(self):
        self.concepts = set()

    def visit_Assign(self, node):
        self.concepts.add("variables")
        self.concepts.add("expressions")
        self.generic_visit(node)

    def visit_AnnAssign(self, node):
        self.concepts.add("variables")
        self.concepts.add("data-types")
        self.generic_visit(node)

    def visit_AugAssign(self, node):
        self.concepts.add("variables")
        self.concepts.add("expressions")
        self.generic_visit(node)

    def visit_Constant(self, node):
        if node.value is None:
            self.concepts.add("null-values")
            self.concepts.add("data-types")
        elif isinstance(node.value, bool):
            self.concepts.add("booleans")
            self.concepts.add("data-types")
        elif isinstance(node.value, str):
            self.concepts.add("strings")
            self.concepts.add("data-types")
        elif isinstance(node.value, (int, float, complex)):
            self.concepts.add("data-types")
        self.generic_visit(node)

    def visit_JoinedStr(self, node):
        self.concepts.add("strings")
        self.concepts.add("data-types")
        self.concepts.add("string-formatting")
        self.generic_visit(node)

    def visit_BoolOp(self, node):
        self.concepts.add("logical-operators")
        self.concepts.add("booleans")
        self.generic_visit(node)

    def visit_UnaryOp(self, node):
        if isinstance(node.op, ast.Not):
            self.concepts.add("logical-operators")
            self.concepts.add("booleans")
        self.generic_visit(node)

    def visit_If(self, node):
        self.concepts.add("conditionals")
        self.generic_visit(node)

    def visit_For(self, node):
        self.concepts.add("loops")
        self.generic_visit(node)

    def visit_AsyncFor(self, node):
        self.concepts.add("loops")
        self.concepts.add("async-await")
        self.generic_visit(node)

    def visit_While(self, node):
        self.concepts.add("loops")
        self.generic_visit(node)

    def visit_FunctionDef(self, node):
        self.concepts.add("functions")
        if node.args.args or node.args.kwonlyargs or node.args.vararg or node.args.kwarg:
            self.concepts.add("parameters")
        if node.name.startswith("test_"):
            self.concepts.add("tests")
        self.generic_visit(node)

    def visit_AsyncFunctionDef(self, node):
        self.concepts.add("functions")
        self.concepts.add("async-await")
        if node.args.args or node.args.kwonlyargs or node.args.vararg or node.args.kwarg:
            self.concepts.add("parameters")
        if node.name.startswith("test_"):
            self.concepts.add("tests")
        self.generic_visit(node)

    def visit_List(self, node):
        self.concepts.add("arrays-and-lists")
        self.generic_visit(node)

    def visit_Dict(self, node):
        self.concepts.add("objects-and-dictionaries")
        self.generic_visit(node)

    def visit_Import(self, node):
        self.concepts.add("imports")
        self.concepts.add("modules")
        for alias in node.names:
            if alias.name in {"os", "sys", "pathlib"}:
                self.concepts.add("files")
            if alias.name in {"os"}:
                self.concepts.add("environment-variables")
            if alias.name == "re":
                self.concepts.add("regular-expressions")
            if is_database_module(alias.name):
                self.concepts.add("databases")
        self.generic_visit(node)

    def visit_ImportFrom(self, node):
        self.concepts.add("imports")
        self.concepts.add("modules")
        if node.module in {"pathlib", "os"}:
            self.concepts.add("files")
        if node.module == "re":
            self.concepts.add("regular-expressions")
        if is_database_module(node.module):
            self.concepts.add("databases")
        self.generic_visit(node)

    def visit_ClassDef(self, node):
        self.concepts.add("classes")
        self.generic_visit(node)

    def visit_Await(self, node):
        self.concepts.add("async-await")
        self.generic_visit(node)

    def visit_Return(self, node):
        self.concepts.add("return-values")
        self.generic_visit(node)

    def visit_Try(self, node):
        self.concepts.add("error-handling")
        self.generic_visit(node)

    def visit_Compare(self, node):
        self.concepts.add("comparison-operators")
        self.concepts.add("booleans")
        self.generic_visit(node)

    def visit_BinOp(self, node):
        self.concepts.add("expressions")
        self.generic_visit(node)

    def visit_Call(self, node):
        if isinstance(node.func, ast.Attribute) and node.func.attr == "append":
            self.concepts.add("arrays-and-lists")
        if isinstance(node.func, ast.Attribute) and node.func.attr in {"read_text", "write_text", "open", "read", "write"}:
            self.concepts.add("files")
        if isinstance(node.func, ast.Attribute) and node.func.attr in {"getenv"}:
            self.concepts.add("environment-variables")
        if isinstance(node.func, ast.Attribute) and node.func.attr == "format":
            self.concepts.add("string-formatting")
        if (
            isinstance(node.func, ast.Attribute)
            and isinstance(node.func.value, ast.Name)
            and node.func.value.id == "re"
            and node.func.attr in {"compile", "match", "search", "findall", "sub", "split", "fullmatch"}
        ):
            self.concepts.add("regular-expressions")
        if isinstance(node.func, ast.Name) and node.func.id == "type":
            self.concepts.add("data-types")
        if isinstance(node.func, ast.Name) and node.func.id == "print":
            self.concepts.add("print-output")
            self.concepts.add("debugging")
        if isinstance(node.func, ast.Name) and node.func.id == "input":
            self.concepts.add("input")
        if isinstance(node.func, ast.Name) and node.func.id == "open":
            self.concepts.add("files")
        if (
            isinstance(node.func, ast.Attribute)
            and node.func.attr in {"execute", "executemany"}
            and first_arg_sql_literal(node)
        ):
            self.concepts.add("databases")
        self.generic_visit(node)


def main():
    source = sys.stdin.read()

    try:
        tree = ast.parse(source)
    except SyntaxError as error:
        print(json.dumps({"ok": False, "error": str(error), "concepts": []}))
        return

    visitor = ConceptVisitor()
    visitor.visit(tree)
    visitor.concepts.update(detect_token_concepts(source))
    print(json.dumps({"ok": True, "concepts": sorted(visitor.concepts)}))


def detect_token_concepts(source):
    concepts = set()
    try:
        tokens = tokenize.generate_tokens(StringIO(source).readline)
        for token in tokens:
            if token.type == tokenize.COMMENT:
                concepts.add("comments")
            if token.string in {"__name__", "__main__"}:
                concepts.add("terminal")
    except tokenize.TokenError:
        pass

    if "os.environ" in source or "os.getenv" in source:
        concepts.add("environment-variables")
    if "sys.argv" in source:
        concepts.add("input")
        concepts.add("terminal")
    if "pdb" in source or "breakpoint(" in source:
        concepts.add("debugging")
    if "requirements.txt" in source or "pyproject.toml" in source or "pip " in source:
        concepts.add("packages")

    return concepts


if __name__ == "__main__":
    main()
