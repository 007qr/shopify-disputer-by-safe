import { useState, useEffect, useMemo, useRef } from 'react'
import { useEndpoints } from './useEndpoints'
import { useConstants } from './useConstants'
import type {
    AccountManagementProps,
    OtpData,
    Tokens,
    UserWorkspace,
    Step,
    ShopifyShop,
    Environment,
    Connection,
    TempData,
    Business,
    ShopifyAuthInfo,
} from '../types/AccountManagement.types'
import { ErrorUtil } from '../utils/error'

export const useAccountManagement = ({
    email,
    phone,
    shopOwner,
    shopName,
    shopId,
    environment,
    domain,
}: AccountManagementProps) => {
    const MAX_TIMER = 120
    const { dashboardEndpoint, usersEndpoint, providerAuthEndpoint } = useEndpoints(environment)
    const { defaultHeaders, SHOPIFY_PROVIDER_ID } = useConstants()
    const initialOtpData: OtpData = {
        already_a_user: false,
        email_id: '',
        request_id: '',
        status_code: 0,
        user_created: false,
        user_id: '',
    }
    const initialTokens: Tokens = {
        token: '',
        exp: '',
        refresh_token: '',
        refresh_exp: '',
    }
    const initialUserWorkspace: UserWorkspace = { user_id: '', workspace_id: '' }

    const savedTokens: Tokens | null = localStorage.getItem('tokens')
        ? JSON.parse(localStorage.getItem('tokens')!)
        : null
    const savedUserWorkspace: UserWorkspace | null = localStorage.getItem('user_workspace')
        ? JSON.parse(localStorage.getItem('user_workspace')!)
        : null

    const [businessType, setBusinessType] = useState<string>('digital')
    const [otpData, setOtpData] = useState<OtpData>(initialOtpData)
    const [otpCode, setOtpCode] = useState<string>('')
    const [otpLoading, setOtpLoading] = useState<boolean>(false)
    const [otpStatus, setOtpStatus] = useState<string>('')
    const [tokens, setTokens] = useState<Tokens>(savedTokens ?? initialTokens)
    const [userWorkspace, setUserWorkspace] = useState<UserWorkspace>(savedUserWorkspace ?? initialUserWorkspace)
    const [step, setStep] = useState<Step>('init')
    const [showResend, setShowResend] = useState<boolean>(false)
    const [allowedResend, setAllowedResend] = useState<boolean>(false)
    const [timer, setTimer] = useState<number>(MAX_TIMER)
    const [redirectUrl, setRedirectUrl] = useState<string>('')
    const [processing, setProcessing] = useState<boolean>(true)
    const [directInstall, setDirectInstall] = useState<boolean>(false)
    const [env, setEnv] = useState<Environment>(environment)
    const [mail, setMail] = useState<string>(email)
    const [safeAppEmbedUrl, setSafeAppEmbedUrl] = useState<string>(dashboardEndpoint)

    const [businessId, setBusinessId] = useState<string>('')
    const [uiError, setUiError] = useState<string>('')
    const otpRequestedRef = useRef(false)

    //=========================CHECKS==========================//

    // Check account and handle OTP or account creation
    const checkDirectInstall = async (
        shopData?: ShopifyShop,
        setErrorMsg?: (msg: string) => void
    ): Promise<boolean | void> => {
        const emailToUse = mail || shopData?.email || ''
        if (!emailToUse) {
            console.log('[checkDirectInstall] No email available, setting directInstall = true')
            setDirectInstall(true)
            return true
        }

        try {
            console.log('[checkDirectInstall] Fetching data with email:', emailToUse)
            const response = await fetch(`/temp-data?email=${encodeURIComponent(emailToUse)}`, {
                method: 'GET',
                headers: defaultHeaders,
            })

            if (!response.ok) {
                const isDirect = true
                setDirectInstall(isDirect)
                return isDirect
            }

            const result = await response.json()

            const tempData = result.data
            const { redirect_url, business_id, shopify_store_name } = tempData ?? {}

            const hasRedirect = Boolean(
                redirect_url && business_id && redirect_url.length > 0 && business_id.length > 0
            )

            console.log('[checkDirectInstall] hasRedirect:', hasRedirect)

            if (hasRedirect) {
                const finalRedirectUrl =
                    `${redirect_url}?status=success&email=${shopData?.email}` +
                    `&business_id=${business_id}&shop_name=${shopify_store_name}`
                setDirectInstall(false)
                setRedirectUrl(finalRedirectUrl)
                console.log('[checkDirectInstall] Redirect URL set:', finalRedirectUrl, 'directInstall = false')
                return false
            } else {
                setDirectInstall(true)
                console.log('[checkDirectInstall] No redirect, setting directInstall = true')
                return true
            }
        } catch (err) {
            setErrorMsg?.('Failed to check account. Please try again.')
            console.error('[checkDirectInstall] ERROR:', err)
            setDirectInstall(true)
            return true
        }
    }

    const checkBusinessAndShopify = async (token: string, workspaceId: string): Promise<Step> => {
        try {
            // Check for existing business
            const responseBusinesses = await fetch(`${usersEndpoint}/api/business/workspace/${workspaceId}`, {
                method: 'GET',
                headers: {
                    ...defaultHeaders,
                    Authorization: `Bearer ${token}`,
                },
            })
            if (!responseBusinesses.ok) {
                return 'create_business'
            }
            const businesses: Business[] = await responseBusinesses.json()
            const curBusiness = businesses.find((b) => b.name === shopName)
            if (!curBusiness) {
                return 'create_business' // No matching business, need to create one
            }
            setBusinessId(curBusiness.id)

            // Check for existing Shopify connection
            const responseConnections = await fetch(`${usersEndpoint}/api/connection/workspace/${workspaceId}`, {
                method: 'GET',
                headers: {
                    ...defaultHeaders,
                    Authorization: `Bearer ${token}`,
                },
            })
            if (!responseConnections.ok) {
                return 'create_shopify'
            }
            const connections: Connection[] = await responseConnections.json()
            const curConnection = connections.find((c) => c.provider_id === SHOPIFY_PROVIDER_ID)
            if (!curConnection) {
                return 'create_shopify' // No Shopify connection, need to create one
            }

            return 'dashboard' // All checks passed, go to dashboard
        } catch (err) {
            console.error('Error checking business and Shopify:', err)
            setUiError('Failed to verify account setup. Please try again.')
            return 'error' // Fallback to business creation on error
        }
    }

    //====================AUTHENTICATION=======================//

    const refreshTokens = async () => {
        try {
            if (!tokens) throw new Error('Cannot renew tokens when not logged in')
            if (!tokens.refresh_token) throw new Error('No valid refresh token available')

            const response = await fetch(`${usersEndpoint}/token/refresh`, {
                method: 'POST',
                headers: {
                    ...defaultHeaders,
                    Authorization: `Bearer ${tokens.refresh_token}`,
                },
            })
            if (!response.ok)
                throw new Error(`Failed to refresh tokens. Please login again. Reason: ${await response.text()}`)
            const data: Tokens = await response.json()
            setTokens(data)
            const encodedTokens = btoa(JSON.stringify(data)) // Use `data` instead of `tokens`
            setSafeAppEmbedUrl(`${dashboardEndpoint}/login-with-tokens?tokens=${encodedTokens}`)
            return data
        } catch (err) {
            const msg = 'Session expired. Please login again.'
            console.error(msg)
            setUiError(msg)
            setStep('error')
        }
    }

    const fetchUserWorkspace = async (token: string): Promise<UserWorkspace | null> => {
        try {
            const userResponse = await fetch(`${usersEndpoint}/user/jwt`, {
                method: 'GET',
                headers: {
                    ...defaultHeaders,
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!userResponse.ok) {
                if (userResponse.status === 401 || userResponse.status === 403) {
                    const newTokens = await refreshTokens()
                    if (!newTokens) {
                        throw new Error('Failed to refresh tokens')
                    }
                    // Retry with new token
                    const retryResponse = await fetch(`${usersEndpoint}/user/jwt`, {
                        method: 'GET',
                        headers: {
                            ...defaultHeaders,
                            Authorization: `Bearer ${newTokens.token}`,
                        },
                    })
                    if (!retryResponse.ok) {
                        throw new Error('Failed to fetch user after token refresh')
                    }
                    const userWorkspaceData = await retryResponse.json()
                    const ids: UserWorkspace = {
                        user_id: userWorkspaceData.user.id,
                        workspace_id: userWorkspaceData.workspace.id,
                    }
                    setUserWorkspace(ids)
                    localStorage.setItem('user_workspace', JSON.stringify(ids))
                    return ids
                } else if (userResponse.status === 404) {
                    throw new Error('User not found')
                } else {
                    throw new Error('Failed to fetch user')
                }
            }

            const userWorkspaceData = await userResponse.json()
            const ids: UserWorkspace = {
                user_id: userWorkspaceData.user.id,
                workspace_id: userWorkspaceData.workspace.id,
            }
            setUserWorkspace(ids)
            localStorage.setItem('user_workspace', JSON.stringify(ids))
            return ids
        } catch (err) {
            console.error('Fetch user failed: ', err)
            setUiError('Failed to fetch user information. Please login again.')
            setStep('error')
            return null
        }
    }

    const autoLogin = async (): Promise<boolean> => {
        console.log('Attempting auto-login with tokens')
        const isMissing =
            !tokens?.token || !tokens?.refresh_token || tokens.token.length === 0 || tokens.refresh_token.length === 0
        try {
            if (isMissing) {
                console.log('No valid tokens for auto-login', tokens)
                setStep('otp_confirm')
                return false
            }

            // Fetch user to get user_id
            console.log('Fetching user id ', tokens)
            const userWorkspaceData = await fetchUserWorkspace(tokens.token)
            if (!userWorkspaceData?.user_id) {
                throw new Error('User ID not returned from server')
            }

            // Update safeAppEmbedUrl with current tokens
            const encodedTokens = btoa(JSON.stringify(tokens))
            setSafeAppEmbedUrl(`${dashboardEndpoint}/login-with-tokens?tokens=${encodedTokens}`)
            setStep('dashboard')
            return true
        } catch (err) {
            console.error('Auto login failed:', err)
            setStep('otp_confirm') // Fallback to email input
            return false
        }
    }

    // Send OTP (used for both login and signup)
    const getOtp = async (): Promise<void> => {
        if (mail?.length < 3) {
            return
        }

        try {
            setTimer(MAX_TIMER)
            setShowResend(true)
            setAllowedResend(false)
            const response = await fetch(`${usersEndpoint}/api/v2/signup/get-code`, {
                method: 'POST',
                headers: defaultHeaders,
                body: JSON.stringify({
                    email: mail,
                    platform: 'shopify-appstore',
                    created_time: Math.floor(Date.now() / 1000).toString(),
                }),
            })
            if (!response.ok) {
                setOtpStatus('Failed to send OTP')
                throw new Error('Failed to send OTP')
            }
            const result: OtpData = await response.json()
            setOtpData(result) // Update otpData with response
            // setStep("otp_confirm"); // For CreateAccount flow
            // console.log('setting otp confirm from getOtp')

            //  Add pending user api
        } catch (err) {
            console.error(err)
        }

        // await addPendingUser(mail)
    }

    // const addPendingUser = async (email: string): Promise<void> => {
    //     try {
    //         await fetch(`${usersEndpoint}/api/add-pending-user`, {
    //             method: 'POST',
    //             headers: defaultHeaders,
    //             body: JSON.stringify({
    //                 email: email,
    //                 platform: 'shopify-appstore',
    //                 created_time: Math.floor(Date.now() / 1000).toString(),
    //             }),
    //         }).catch((err) => console.error(err))
    //     } catch (err) {
    //         console.error(err)
    //     }
    // }

    // Authenticate user with OTP
    const authenticateUser = async (code: string): Promise<void> => {
        try {
            const response = await fetch(`${usersEndpoint}/api/v2/authenticate/jwt`, {
                method: 'POST',
                headers: { ...defaultHeaders, 'X-Email': mail },
                body: JSON.stringify({
                    method_id: otpData.email_id,
                    email: mail,
                    code,
                }),
            })
            const result: Tokens = await response.json()
            if (!response.ok) {
                setOtpStatus(
                    response.status === 404 || response.status === 400
                        ? 'Wrong OTP Code'
                        : response.status === 401
                          ? 'Token expired'
                          : 'Connection issue'
                )
                setOtpLoading(false)
                throw new Error('Failed to validate OTP')
            }
            setTokens(result)
            setTimer(MAX_TIMER)
            setAllowedResend(false)
            localStorage.setItem('tokens', JSON.stringify(result))
            const encodedTokens = btoa(JSON.stringify(result))
            setSafeAppEmbedUrl(`${dashboardEndpoint}/login-with-tokens?tokens=${encodedTokens}`)

            // Check user status and set next step
            if (otpData.already_a_user) {
                // Fetch user workspace to ensure user_id and workspace_id are available
                const userWorkspaceData = await fetchUserWorkspace(result.token)
                if (!userWorkspaceData?.user_id || !userWorkspaceData?.workspace_id) {
                    throw new Error('Failed to fetch user workspace after authentication')
                }

                // Existing user: check business and Shopify
                const nextStep = await checkBusinessAndShopify(result.token, userWorkspaceData.workspace_id)

                setStep(nextStep)
            } else {
                // New user: backend handles creation via Shopify callback, go to dashboard
                setStep('dashboard')
            }
        } catch (err) {
            console.error(err)
            throw err
        } finally {
            setOtpLoading(false)
            setOtpCode('')
            localStorage.setItem('otp', JSON.stringify(otpData))
        }
    }

    //====================== ENTITY CREATION ========================//

    // Create user
    const createUser = async (_phone?: string): Promise<void> => {
        try {
            const response = await fetch(`${usersEndpoint}/api/user`, {
                method: 'POST',
                headers: {
                    ...defaultHeaders,
                    'X-User-Provider': `${otpData.user_id}`,
                    Authorization: `Bearer ${tokens.token}`,
                },
                body: JSON.stringify({
                    email: mail,
                    phone: _phone || phone,
                    merchant_accs: 0,
                    full_name: shopOwner,
                }),
            })
            if (!response.ok) {
                console.error(`Failed to create user: ${await response.text()}`)
                throw new Error('Failed to create user. Please retry the process.')
            }

            const result: { data: UserWorkspace } = await response.json()
            setUserWorkspace(result.data)
            localStorage.setItem('user_workspace', JSON.stringify(result.data))
            const updatedOtpData: OtpData = {
                ...otpData,
                already_a_user: true,
            }
            setOtpData(updatedOtpData)
            localStorage.setItem('otp', JSON.stringify(updatedOtpData))
            setStep('create_business')
        } catch (err) {
            setUiError(ErrorUtil.errorToString(err))
            setStep('error')
        }
    }

    const createBusiness = async (): Promise<void> => {
        try {
            if (!userWorkspace.workspace_id) {
                console.error(
                    `createBusiness(): Invalid workspace_id. Workspace ID: ${userWorkspace.workspace_id}, User ID: ${userWorkspace.user_id}`
                )
                throw new Error('User has not been created. Please retry the process.')
            }
            const username = domain.split('.')[0]

            const responseBusinesses = await fetch(
                `${usersEndpoint}/api/business/workspace/${userWorkspace.workspace_id}`,
                {
                    method: 'GET',
                    headers: {
                        ...defaultHeaders,
                        Authorization: `Bearer ${tokens.token}`,
                    },
                }
            )
            if (!responseBusinesses.ok) {
                console.error(
                    `createBusiness(): Failed to fetch businesses. Response: ${await responseBusinesses.text()}`
                )
                throw new Error('Failed to fetch businesses.')
            }
            const businesses: Business[] = await responseBusinesses.json()
            const curBusiness = businesses.find((b) => b.name === shopName)
            if (curBusiness) {
                setBusinessId(curBusiness.id)
                setStep('create_shopify')
                return
            }

            const response = await fetch(`${usersEndpoint}/api/business`, {
                method: 'POST',
                headers: { ...defaultHeaders, Authorization: `Bearer ${tokens.token}` },
                body: JSON.stringify({
                    name: shopName,
                    email,
                    phone,
                    username,
                    owner_name: shopOwner,
                    website: domain,
                    description: `${shopName} SafeApp business, created via Shopify App`,
                    industry: '',
                    sales_channel: businessType,
                    delivery_method: businessType,
                    workspace_id: userWorkspace.workspace_id,
                }),
            })
            if (!response.ok) {
                console.error(`createBusiness(): Failed to create business. Response: ${await response.text()}`)
                throw new Error('Failed to create business.')
            }
            const result: { data: Business } = await response.json()
            setBusinessId(result.data.id)
            setStep('create_shopify')
        } catch (err) {
            setUiError(ErrorUtil.errorToString(err))
            setStep('error')
        }
    }

    const createShopify = async (): Promise<void> => {
        try {
            if (!businessId || businessId.length < 3) {
                console.error(
                    `createShopify(): Invalid business_id. Business ID: ${businessId}, User ID: ${userWorkspace.user_id}`
                )
                throw new Error('Cannot connect Shopify to invalid business.')
            }
            const now = new Date().toISOString()
            const username = domain.split('.')[0]

            const responseConnections = await fetch(
                `${usersEndpoint}/api/connection/workspace/${userWorkspace.workspace_id}`,
                {
                    method: 'GET',
                    headers: {
                        ...defaultHeaders,
                        Authorization: `Bearer ${tokens.token}`,
                    },
                }
            )
            if (!responseConnections.ok) {
                console.error(
                    `createShopify(): Failed to fetch connections. Response: ${await responseConnections.text()}`
                )
                throw new Error('Failed to fetch connections.')
            }
            const connections: Connection[] = await responseConnections.json()
            const curConnection = connections.find((c) => c.provider_id === SHOPIFY_PROVIDER_ID)
            if (curConnection) {
                setStep('finish_creation')
                return
            }

            const authInfoResponse = await fetch(`${providerAuthEndpoint}/api/shopify/shopify-data/${shopId}`, {
                method: 'GET',
                headers: {
                    ...defaultHeaders,
                    Authorization: `Bearer ${tokens.token}`,
                },
            })

            let existingAuthInfo: ShopifyAuthInfo | null = null

            if (authInfoResponse.ok) {
                existingAuthInfo = (await authInfoResponse.json()).data

                const current_user_id = JSON.parse(localStorage.getItem('user_workspace')!).user_id
                if (existingAuthInfo?.user_id !== current_user_id) {
                    console.error(`createShopify(): Invalid authInfo. User ID: ${current_user_id}`)
                    throw new Error(
                        'This Shopify account has already been connected to a SafeApp account. Please login with the proper email.'
                    )
                }
            }

            const response = await fetch(`${usersEndpoint}/api/connection`, {
                method: 'POST',
                headers: { ...defaultHeaders, Authorization: `Bearer ${tokens.token}` },
                body: JSON.stringify({
                    name: `${shopName}'s Shopify`,
                    description: `${shopName}'s Shopify connection, created via Shopify App`,
                    thumbnail: '',
                    connection_status: true,
                    last_sync: now,
                    created_at: now,
                    provider_id: SHOPIFY_PROVIDER_ID,
                    workspace_id: userWorkspace.workspace_id,
                    business_id: businessId,
                    meta: { store: username, type: 'Shopify' },
                }),
            })
            if (!response.ok) {
                console.error(
                    `createShopify(): Failed to create Shopify connection. Response: ${await response.text()}`
                )
                throw new Error('Failed to create Shopify connection.')
            }
            const connectionData: Connection = await response.json()

            const tempResponse = await fetch(`${providerAuthEndpoint}/api/shopify/temp-data-shop-id/${shopId}`, {
                method: 'GET',
                headers: {
                    ...defaultHeaders,
                    Authorization: `Bearer ${tokens.token}`,
                },
            })
            if (!tempResponse.ok) {
                console.error(`createShopify(): Failed to fetch temp data. Response: ${await tempResponse.text()}`)
                throw new Error('Failed to fetch temp data.')
            }
            const tempData: TempData = (await tempResponse.json()).data

            let finalAuthInfo = {
                provider: 'Shopify',
                provider_account_id: shopId,
                connection_id: connectionData.id,
                business_id: businessId,
                access_token: tempData.accessToken,
                scope: 'read_write',
                token_type: 'Bearer',
                user_id: userWorkspace.user_id,
                shop_name: shopName,
                email,
                id_token: domain,
                verified_email: true,
                mobile_phone: phone,
                name: shopOwner,
            }

            const regResponse = await fetch(`${providerAuthEndpoint}/api/shopify/auth-info`, {
                method: 'POST',
                headers: {
                    ...defaultHeaders,
                    Authorization: `Bearer ${tokens.token}`,
                },
                body: JSON.stringify(finalAuthInfo),
            })
            if (!regResponse.ok) {
                console.error(
                    `createShopify(): Failed to register Shopify connection. Response: ${await regResponse.text()}`
                )
                throw new Error('Failed to register Shopify connection.')
            }

            setStep('finish_creation')
        } catch (err) {
            setUiError(ErrorUtil.errorToString(err))
            setStep('error')
        }
    }

    const validatePhone = (phone: string) => {
        if (phone.length > 0) {
            if (phone.length < 3 || phone.length > 32) {
                return '3 < Phone < 32 (characters)'
            }
            if (
                !/^(\+{0,})(\d{0,})([(]{1}\d{1,3}[)]{0,}){0,}(\s?\d+|\+\d{2,3}\s{1}\d+|\d+){1}[\s|-]?\d+([\s|-]?\d+){1,2}(\s){0,}$/gm.test(
                    phone
                )
            ) {
                return 'Only numbers are allowed'
            }
        }
        return true
    }

    // Event Handlers
    const goToSafeApp = () => {
        if (hasTokens) {
            const encodedTokens = btoa(JSON.stringify(tokens))
            window.open(`${dashboardEndpoint}/login-with-tokens?tokens=${encodedTokens}`, '_blank')
        } else {
            window.open(`${dashboardEndpoint}`)
        }
    }

    const hasTokens = useMemo(() => {
        return (tokens?.token && tokens.token.length > 0) || (tokens?.refresh_token && tokens.refresh_token.length > 0)
    }, [tokens])

    const logout = () => {
        setTokens(initialTokens)
        setOtpData(initialOtpData)
        setUserWorkspace(initialUserWorkspace)
        setShowResend(false)
        setAllowedResend(false)
        setOtpCode('')
        setOtpLoading(false)
        setRedirectUrl('')
        setSafeAppEmbedUrl(dashboardEndpoint)
        localStorage.clear()
        setStep('otp_confirm')
    }

    const onOtpCode = async (value: string) => {
        setOtpStatus('')
        setOtpCode(value)
        setOtpLoading(true)
        setShowResend(false)
        await authenticateUser(value).finally(() => {
            setOtpLoading(false)
            setShowResend(true)
        })
    }

    // Effects
    useEffect(() => {
        let timeoutId: ReturnType<typeof setTimeout> | null = null

        if (step === 'otp_confirm' && !otpRequestedRef.current) {
            otpRequestedRef.current = true
            timeoutId = setTimeout(() => getOtp(), 1000)
        }

        if (step !== 'otp_confirm') {
            otpRequestedRef.current = false
        }

        return () => {
            if (timeoutId) {
                clearTimeout(timeoutId)
                otpRequestedRef.current = false
            }
        }
    }, [step])

    useEffect(() => {
        let timeoutId: ReturnType<typeof setTimeout> | null = null

        if (step === 'create_user') {
            timeoutId = setTimeout(() => createUser(), 1000)
        }

        if (tokens.token && userWorkspace.workspace_id) {
            if (step === 'create_business') {
                timeoutId = setTimeout(() => createBusiness(), 1000)
            }
            if (step === 'create_shopify' && businessId.length > 0) {
                timeoutId = setTimeout(() => createShopify(), 1000)
            }
        }

        return () => {
            if (timeoutId) clearTimeout(timeoutId)
        }
    }, [step, businessId, tokens.token, userWorkspace.workspace_id])

    useEffect(() => {
        if (!allowedResend && showResend) {
            const interval = setInterval(() => {
                setTimer((prev) => {
                    if (prev <= 1) {
                        setAllowedResend(true)
                        return MAX_TIMER
                    }
                    return prev - 1
                })
            }, 1000)
            return () => clearInterval(interval)
        }
    }, [allowedResend, showResend])

    return {
        state: {
            step,
            otpCode,
            otpLoading,
            otpStatus,
            showResend,
            allowedResend,
            timer,
            redirectUrl,
            processing,
            directInstall,
            tokens,
            userWorkspace,
            safeAppEmbedUrl,
            uiError,
            email: mail,
            environment: env,
            hasTokens,
            phone,
            businessType,
        },
        setters: {
            setStep,
            setEmail: setMail,
            setEnvironment: setEnv,
            setProcessing,
            setSafeAppEmbedUrl,
            setBusinessType,
        },
        auth: {
            autoLogin,
            refreshTokens,
            getOtp,
            authenticateUser,
            onOtpCode,
            logout,
            validatePhone,
        },
        entityCreation: {
            createUser,
            createBusiness,
            createShopify,
        },
        navigation: {
            goToSafeApp,
        },
        props: {
            shopId,
            shopName,
            shopOwner,
            domain,
            phone,
        },
        checks: {
            checkDirectInstall,
            checkBusinessAndShopify,
        },
    }
}
