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

  guestbook_settings = var.enable_guestbook_storage ? {
    GUESTBOOK_STORAGE_CONNECTION = azurerm_storage_account.guestbook[0].primary_connection_string
    GUESTBOOK_README_URL         = "https://raw.githubusercontent.com/Shubhankart101/Shubhankart101/main/README.md"
  } : {}
}

resource "azurerm_resource_group" "portfolio" {
  name     = var.resource_group_name
  location = var.location
  tags     = local.tags
}

resource "azurerm_storage_account" "guestbook" {
  count                    = var.enable_guestbook_storage ? 1 : 0
  name                     = var.guestbook_storage_account_name
  resource_group_name      = azurerm_resource_group.portfolio.name
  location                 = azurerm_resource_group.portfolio.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  min_tls_version          = "TLS1_2"
  tags                     = local.tags
}

resource "azurerm_storage_table" "guestbook" {
  count                = var.enable_guestbook_storage ? 1 : 0
  name                 = "guestbook"
  storage_account_name = azurerm_storage_account.guestbook[0].name
}

# Free tier: static hosting plus managed Functions for /api. Site content is uploaded separately
# (GitHub Actions or infra/deploy.ps1) with the deployment token.
resource "azurerm_static_web_app" "portfolio" {
  name                = var.site_name
  resource_group_name = azurerm_resource_group.portfolio.name
  location            = azurerm_resource_group.portfolio.location
  sku_tier            = "Free"
  sku_size            = "Free"
  app_settings        = merge(local.spotify_settings, local.guestbook_settings)
  tags                = local.tags
}
