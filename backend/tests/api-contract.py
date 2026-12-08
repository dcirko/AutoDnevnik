import json
import sys
from pathlib import Path

from jsonschema import Draft7Validator
from openapi_spec_validator import validate
from openapi_spec_validator.readers import read_from_filename


api_docs = Path(__file__).resolve().parents[1] / "resources" / "api-docs"
spec, base_uri = read_from_filename(str(api_docs / "openapi.yaml"))
validate(spec, base_uri=base_uri)
print("OpenAPI je valjan.")

methods = {"get", "post", "put", "patch", "delete", "head", "options", "trace"}
documented = {
    (method.upper(), path)
    for path, operations in spec["paths"].items()
    for method in operations.keys() & methods
}
routes = {
    (method, "/" + route["uri"].lstrip("/"))
    for route in json.load(sys.stdin)
    if route["uri"] == "/" or route["uri"].startswith("api/v1/")
    for method in route["method"].split("|")
    if method != "HEAD" or route["method"] == "HEAD"
}
if documented != routes:
    sys.exit(f"Bez dokumentacije: {sorted(routes - documented)}\nBez rute: {sorted(documented - routes)}")
print(f"OpenAPI pokriva svih {len(routes)} Laravelovih API operacija.")

schema = json.loads((api_docs / "create-article.schema.json").read_text(encoding="utf-8"))
Draft7Validator.check_schema(schema)
validator = Draft7Validator(schema)
create = spec["paths"]["/api/v1/cms/articles"]["post"]
input_schema, required = create["requestBody"]["content"]["application/json"]["schema"]["allOf"]
component = spec["components"]["schemas"][input_schema["$ref"].rsplit("/", 1)[1]]
if schema["properties"] != component["properties"] or set(schema["required"]) != set(required["required"]):
    sys.exit("JSON Schema i OpenAPI opis unosa vijesti razlikuju se.")

valid = {
    "title": "Priprema vozila za zimu",
    "summary": "Što provjeriti prije prvog mraza.",
    "category_id": 1,
    "content_html": "<p>Provjeri stanje guma i tekućina.</p>",
}
validator.validate(valid)
print("JSON Schema prihvaća valjani primjer stvaranja vijesti.")

invalid = {**valid, "category_id": "neispravno", "title": ""}
invalid_fields = {tuple(error.path) for error in validator.iter_errors(invalid)}
if invalid_fields != {("category_id",), ("title",)}:
    sys.exit(f"Nevaljani primjer nije odbijen na očekivanim poljima: {invalid_fields}")
print("JSON Schema odbija nevaljani primjer na poljima category_id i title.")
