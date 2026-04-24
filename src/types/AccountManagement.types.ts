import type { useAccountManagement } from '../hooks/useAccountManagement';

/************************
         TYPES
************************/
export interface ShopifyShop {
    id: string
    name?: string | null
    email?: string | null
    phone?: string | null
    shopOwner?: string | null
    domain?: string | null
    city?: string | null
    countryName?: string | null
}

export interface AccountManagementProps {
    email: string
    phone: string
    shopOwner: string
    shopName: string
    shopId: string
    domain: string
    environment: Environment
}

export type AccountManagementStore = ReturnType<typeof useAccountManagement>

export interface OtpData {
    already_a_user: boolean
    email_id: string
    request_id: string
    status_code: number
    user_created: boolean
    user_id: string
}

export interface Tokens {
    token: string
    exp: string
    refresh_token: string
    refresh_exp: string
}

export interface UserWorkspace {
    user_id: string
    workspace_id: string
}

export interface Connection {
    id: string
    provider_id: string
    workspace_id: string
    business_id: string
    name: string
    description: string
    thumbnail: string
    connection_status: boolean
    last_sync: string
    created_at: string
    meta: {
        store: string
        type: string
    }
}

export interface Business {
    id: string
    name: string
    email: string
    phone: string
    username: string
    owner_name: string
    website: string
    description: string
    industry: string
    sales_channel: string
    delivery_method: string
    workspace_id: string
}

export interface OAuthStateResponse {
    data: {
        redirect_url: string
        business_id: string
        shopify_store_name: string
    }
}

export interface ShopifyAuthInfo {
    shop_id: string
    connection_id: string
    business_id: string
    access_token: string
    scope?: string
    user_id?: string
    shop_name?: string
    shopify_domain?: string
    email?: string
    mobile_phone?: string
    name?: string
}

// Type for environment to ensure type safety
export type Environment = 'development' | 'production' | string

export type Step =
    | 'init'
    | 'error'
    | 'otp_confirm'
    // | 'create_user'
    // | 'create_business'
    // | 'create_shopify'
    // | 'finish_creation'
    | 'finish_redirect'
    | 'dashboard'
    | 'additional_info'

// Represents the structure of the Shopify shop data
export type TempData = {
    accessToken: string // Shopify access token
    address1: string // Primary address line
    address2: string // Secondary address line (empty in sample)
    checkoutApiSupported: boolean // Whether checkout API is supported
    city: string // City of the shop's address
    cookieConsentLevel: string | null // Cookie consent level, nullable
    country: string // Country code (e.g., "US")
    countryCode: string // ISO country code
    countryName: string // Full country name
    countyTaxes: boolean // Whether county taxes apply
    createdAt: string // ISO timestamp of shop creation
    currency: string // Default currency (e.g., "USD")
    customerAccountsV2: {
        customerAccountsVersion: string // e.g., "CLASSIC"
        loginLinksVisibleOnStorefrontAndCheckout: boolean
        loginRequiredAtCheckout: boolean
        url: string | null // Customer accounts URL, nullable
    }
    customerEmail: string // Email for customer contact
    disabledWebhooks: string[] | null // List of disabled webhooks, nullable
    domain: string // Shopify domain (e.g., "quickstart-15f67149.myshopify.com")
    eligibleForCardReaderGiveaway: boolean | null // Eligibility for card reader giveaway
    eligibleForPayments: boolean // Whether shop is eligible for payments
    email: string // Shop email
    enabledPresentmentCurrencies: string[] // List of supported currencies (e.g., ["AED", "AUD", ...])
    finances: boolean // Whether finances are enabled
    forceSsl: boolean | null // Whether SSL is forced
    googleAppsDomain: string | null // Google Apps domain, nullable
    googleAppsLoginEnabled: boolean | null // Google Apps login status
    grantedScopes: string[] // List of granted API scopes
    hasDiscounts: boolean // Whether shop has discounts
    hasGiftCards: boolean // Whether shop supports gift cards
    hasStorefront: boolean // Whether shop has a storefront
    ianaTimezone: string // IANA timezone (e.g., "America/New_York")
    id: string // Unique shop ID
    installedViaApiKey: string // API key used for installation
    latitude: number // Shop location latitude
    longitude: number // Shop location longitude
    marketingSmsContentEnabledAtCheckout: boolean // SMS marketing at checkout
    moneyFormat: string // Format for money display (e.g., "${{amount}}")
    moneyInEmailsFormat: string // Money format in emails
    moneyWithCurrencyFormat: string // Money format with currency
    moneyWithCurrencyInEmailsFormat: string // Money with currency in emails
    multiLocationEnabled: boolean // Whether multiple locations are enabled
    myshopifyDomain: string // Shopify domain (same as domain)
    name: string // Shop name
    passwordEnabled: boolean // Whether password protection is enabled
    phone: string // Shop phone number
    planDisplayName: string // Display name of Shopify plan (e.g., "Developer Preview")
    planName: string // Internal plan name (e.g., "partner_test")
    preLaunchEnabled: boolean // Whether shop is in pre-launch mode
    primaryLocale: string // Primary language code (e.g., "en")
    primaryLocation: string // ID of primary location
    primaryLocationId: string // Alias for primary location ID
    province: string // Province or state name
    provinceCode: string // Province/state code (e.g., "OR")
    registeredWebhooks: {
        [key: string]: {
            namespaces: string[] // Webhook namespaces
            privateNamespaces: string[] | null // Private webhook namespaces
        }
    } // Registered webhooks with dynamic keys
    requiresExtraPaymentsAgreement: boolean // Whether extra payments agreement is needed
    setupRequired: boolean // Whether setup is required
    shopOwner: string // Name of shop owner
    shopifyCreatedAt: string // ISO timestamp of Shopify creation
    shopifyUpdatedAt: string // ISO timestamp of last Shopify update
    source: string | null // Source of shop creation, nullable
    state: {
        created: string // Shop state (e.g., "installed")
    }
    taxShipping: boolean | null // Whether shipping is taxed
    taxesIncluded: boolean // Whether taxes are included in prices
    timezone: string // Timezone with GMT offset
    transactionalSmsDisabled: boolean // Whether transactional SMS is disabled
    typename: string | null // Type name, nullable
    updatedAt: string // ISO timestamp of last update
    weightUnit: string // Unit for weight (e.g., "lb")
    zipCode: string // ZIP/postal code
}
