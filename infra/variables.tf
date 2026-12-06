variable "subscription_id" {
  description = "Azure subscription to deploy into."
  type        = string
  default     = "1a264b52-6e39-4f81-a653-fbf2b8e98b10"
}

variable "resource_group_name" {
  description = "New resource group that holds the portfolio site."
  type        = string
  default     = "rg-portfolio-desk"
}

variable "location" {
  description = "Static Web Apps region (the site itself is served from a global CDN)."
  type        = string
  default     = "eastasia"

  validation {
    condition     = contains(["eastasia", "westeurope", "eastus2", "centralus", "westus2"], var.location)
    error_message = "Static Web Apps is only available in eastasia, westeurope, eastus2, centralus and westus2."
  }
}

variable "site_name" {
  description = "Static Web App name."
  type        = string
  default     = "swa-shubhankar-desk"
}

# Optional: credentials for the live /spotify.svg card. Pass them as TF_VAR_spotify_* on every
# apply; without them the site falls back to the static spotify.json snapshot.
variable "spotify_client_id" {
  type      = string
  default   = ""
  sensitive = true
}

variable "spotify_client_secret" {
  type      = string
  default   = ""
  sensitive = true
}

variable "spotify_refresh_token" {
  type      = string
  default   = ""
  sensitive = true
}

variable "enable_guestbook_storage" {
  description = "Provision an Azure Storage Table for persistent web guestbook entries."
  type        = bool
  default     = true
}

variable "guestbook_storage_account_name" {
  description = "Globally unique lowercase alphanumeric name for the guestbook Storage Account."
  type        = string
  default     = "swashubhankardeskgb"
}
