import json
from pathlib import Path
from django.db import migrations


def load_catalog():
    catalog_path = Path(__file__).resolve().parents[3] / "frontend" / "public" / "projects.json"
    return json.loads(catalog_path.read_text(encoding="utf-8"))


def sync_all_featured_projects(apps, schema_editor):
    Project = apps.get_model("portfolio_api", "Project")
    for idx, item in enumerate(load_catalog()):
        defaults = {
            "title": item["title"],
            "category": item["category"],
            "summary": item["summary"],
            "description": item["description"],
            "stack": item["stack"],
            "repo_url": item["repo_url"],
            "demo_url": item.get("demo_url", ""),
            "featured": True,
            "sort_order": idx,
        }
        Project.objects.update_or_create(slug=item["slug"], defaults=defaults)


class Migration(migrations.Migration):
    dependencies = [("portfolio_api", "0003_update_latest_featured_projects")]

    operations = [migrations.RunPython(sync_all_featured_projects, migrations.RunPython.noop)]
