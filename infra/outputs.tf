output "resource_group_name" {
  value = azurerm_resource_group.portfolio.name
}

output "static_web_app_name" {
  value = azurerm_static_web_app.portfolio.name
}

output "url" {
  value = "https://${azurerm_static_web_app.portfolio.default_host_name}"
}

output "deployment_token" {
  description = "Deployment token for the SWA CLI / GitHub Action (secret AZURE_STATIC_WEB_APPS_API_TOKEN)."
  value       = azurerm_static_web_app.portfolio.api_key
  sensitive   = true
}
