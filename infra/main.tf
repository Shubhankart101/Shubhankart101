locals {
  tags = {
    project    = "portfolio-desk"
    source     = "github.com/Shubhankart101/Shubhankart101"
    managed_by = "terraform"
  }

  spotify_settings = var.spotify_client_id == "" ? {} : {
    SPOTIFY_CLIENT_ID     = var.spotify_client_id
    SPOTIFY_CLIENT_SECRET = var.spotify_client_secret
    SPOTIFY_REFRESH_TOKEN = var.spotify_refresh_token
  }
}

resource "azurerm_resource_group" "portfolio" {
  name     = var.resource_group_name
  location = var.location
  tags     = local.tags
}

# Free tier: static hosting plus managed Functions for /api. Site content is uploaded separately
# (GitHub Actions or infra/deploy.ps1) with the deployment token.
resource "azurerm_static_web_app" "portfolio" {
  name                = var.site_name
  resource_group_name = azurerm_resource_group.portfolio.name
  location            = azurerm_resource_group.portfolio.location
  sku_tier            = "Free"
  sku_size            = "Free"
  app_settings        = local.spotify_settings
  tags                = local.tags
}
