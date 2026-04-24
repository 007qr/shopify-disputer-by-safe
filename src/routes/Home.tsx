// import { useFindFirst, useQuery } from '@gadgetinc/react'
// import { Card, InlineStack, Button, Layout, Page, BlockStack } from '@shopify/polaris'
// import { ExitIcon } from '@shopify/polaris-icons'
// import { useEffect, type JSX } from 'react'
// import { api } from '../api'
// import { useAccountManagement } from '../hooks/useAccountManagement'
// import CreateAccount from '../components/AccountManagement/CreateAccount'
// // import EmailCustomizer from '../components/AccountManagement/EmailCustomizer'
// import OtpConfirm from '../components/AccountManagement/OtpConfirm'
// import FinishStep from '../components/AccountManagement/FinishStep'
// import Dashboard from '../components/Dashboard/Dashboard'
// import AppLoading from '../components/App/AppLoading'
// import AppError from '../components/App/AppError'
// import type { Environment, Step } from '../types/AccountManagement.types'
// import './Home.css'
// import FinishStepRedirect from '../components/AccountManagement/FinishStepRedirect'
// import AdditionalInfo from '../components/AccountManagement/AdditionalInfo'
// import { IconExternal } from '../assets/icons/IconExternal'
// // import ChatLauncher from '../components/Support-Chat/support-chat'

// interface GadgetMeta {
//     gadgetMeta: {
//         slug: string
//         editURL: string
//         environmentSlug: string
//     }
// }

// const gadgetMetaQuery = `
//   query {
//     gadgetMeta {
//       slug
//       editURL
//       environmentSlug
//     }
//   }
// `

// const appInfoQuery = `
//   query {
//     shopifyApp(id: "152973213697") {
//       id
//       handle
//     }
//   }
// `

// export default function Home(): JSX.Element {
//     const [shopQuery, refreshShopQuery] = useFindFirst(api.shopifyShop, {})
//     const [metaQuery, refreshMetaQuery] = useQuery<GadgetMeta>({ query: gadgetMetaQuery })
//     const [appQuery, refreshAppQuery] = useQuery<{
//         shopifyApp: { id: string; handle: string }
//     }>({ query: appInfoQuery })

//     const environment = window.gadgetConfig.environment ?? 'production'

//     const accMgmt = useAccountManagement({
//         email: shopQuery?.data?.email ?? '',
//         phone: shopQuery?.data?.phone ?? '',
//         shopOwner: shopQuery?.data?.shopOwner ?? '',
//         shopName: shopQuery?.data?.name ?? '',
//         shopId: shopQuery?.data?.id ?? '',
//         domain: shopQuery?.data?.domain ?? '',
//         environment: environment as Environment,
//     })

//     useEffect(() => {
//         const email = shopQuery?.data?.email ?? ''
//         if (email && accMgmt.state.email !== email) {
//             accMgmt.setters.setEmail(email)
//         }
//     }, [shopQuery?.data?.email, accMgmt.state.email])

//     const stepComponents: Record<Step, JSX.Element> = {
//         init: <AppLoading />,
//         error: <AppError error={accMgmt.state.uiError} accMgmt={accMgmt} />,
//         additional_info: <AdditionalInfo {...accMgmt} />,
//         // confirm_email: <EmailCustomizer {...accMgmt} />,
//         // email_customizer: <EmailCustomizer {...accMgmt} />,
//         otp_confirm: <OtpConfirm {...accMgmt} />,
//         // create_user: <CreateAccount {...accMgmt} />,
//         // create_business: <CreateAccount {...accMgmt} />,
//         // create_shopify: <CreateAccount {...accMgmt} />,
//         // finish_creation: <FinishStep {...accMgmt} />,
//         finish_redirect: <FinishStepRedirect {...accMgmt} />,
//         dashboard: <Dashboard {...accMgmt} />,
//     }

//     useEffect(() => {
//         if (
//             appQuery?.data &&
//             appQuery.data?.shopifyApp &&
//             appQuery.data.shopifyApp.handle &&
//             !appQuery.fetching &&
//             localStorage.getItem('shopify_app_name') == null
//         ) {
//             localStorage.setItem('shopify_app_name', appQuery.data.shopifyApp.handle)
//         }
//         if (shopQuery?.data && shopQuery.data?.domain && localStorage.getItem('shopify_store_name') == null) {
//             const domain = shopQuery?.data?.domain?.toString() ?? ''
//             const shopName = domain.split('.')[0]
//             localStorage.setItem('shopify_store_name', shopName)
//         }
//     }, [appQuery, shopQuery])

//     useEffect(() => {
//         const initialize = async () => {
//             if (!shopQuery?.data || !metaQuery?.data || !shopQuery.data.email || !shopQuery.data.domain) return

//             // const email = localStorage.getItem('email') ?? shopQuery.data.email ?? ''
//             // if (email) {
//             //     accMgmt.setters.setEmail(email)
//             //     localStorage.setItem('email', email)
//             // }

//             try {
//                 const directInstall = await accMgmt.checks.checkDirectInstall(shopQuery.data, (msg) =>
//                     console.error(msg)
//                 )
//                 // We have tokens. If this is NOT a direct install flow, we can redirect to SafeApp.
//                 if (directInstall === false) {
//                     console.log('Not direct install, going to SafeApp')
//                     accMgmt.setters.setStep('finish_redirect')
//                     return
//                 }

//                 const loggedIn = await accMgmt.auth.autoLogin()
//                 if (!loggedIn) {
//                     accMgmt.setters.setStep('otp_confirm')
//                 }
//             } catch (err) {
//                 console.error('Initialization failed:', err)
//                 accMgmt.setters.setStep('error')
//             } finally {
//                 accMgmt.setters.setProcessing(false)
//             }
//         }

//         initialize()
//     }, [shopQuery, metaQuery])

//     if (shopQuery?.error || metaQuery?.error) {
//         return <AppError error={shopQuery?.error?.toString() ?? metaQuery?.error?.toString()} accMgmt={accMgmt} />
//     }

//     if (
//         accMgmt.state.processing ||
//         shopQuery?.fetching ||
//         metaQuery?.fetching ||
//         !shopQuery?.data ||
//         !metaQuery?.data
//     ) {
//         return <AppLoading />
//     }

//     return (
//         <Page
//             title="Disputer - Safe App"
//             primaryAction={
//                 <>
//                     <button
//                         style={{
//                             display: 'flex',
//                             alignItems: 'center',
//                             justifyContent: 'center',
//                             background: '#1d4ed8',
//                             color: 'white',
//                             padding: '10px',
//                             fontSize: '13px',
//                             fontWeight: '800',
//                             borderRadius: '0.5rem',
//                             border: 'none',
//                             cursor: 'pointer',
//                         }}
//                         onClick={() => accMgmt.navigation.goToSafeApp()}
//                     >
//                         <IconExternal
//                             style={{
//                                 width: '15px',
//                                 height: '15px',
//                                 marginRight: '8px',
//                             }}
//                         />
//                         Open Safe App
//                     </button>
//                 </>
//             }
//             secondaryActions={
//                 <InlineStack gap="200">
//                     {/*{accMgmt.state.step === 'otp_confirm' && (
//                         <Button
//                             icon={ChevronLeftIcon}
//                             variant="secondary"
//                             onClick={() => accMgmt.setters.setStep('otp_confirm')}
//                         >
//                             Back
//                         </Button>
//                     )}*/}
//                     {Boolean(accMgmt.state?.tokens?.token.trim()) &&
//                         Boolean(accMgmt.state?.tokens?.refresh_token.trim()) && (
//                             <Button
//                                 icon={ExitIcon}
//                                 variant="primary"
//                                 tone="critical"
//                                 onClick={() => accMgmt.auth.logout()}
//                             >
//                                 Logout
//                             </Button>
//                         )}
//                 </InlineStack>
//             }
//         >
//             <Layout>
//                 {accMgmt.state.step !== 'dashboard' && (
//                     <Layout.Section variant="fullWidth">
//                         {/*<AppLogo />*/}
//                         {/*<AppBanner />*/}
//                     </Layout.Section>
//                 )}

//                 <Layout.Section variant="fullWidth">
//                     {accMgmt.state.step === 'dashboard' ? (
//                         <Dashboard {...accMgmt} />
//                     ) : (
//                         <Card padding="1000">
//                             <BlockStack gap="500" align="center" inlineAlign="center">
//                                 {stepComponents[accMgmt.state.step] || <AppLoading />}
//                             </BlockStack>
//                         </Card>
//                     )}
//                 </Layout.Section>

//                 {/*{accMgmt.state.step !== 'dashboard' && (
//                     <Layout.Section variant="fullWidth">
//                         <AppFooter {...shopQuery?.data} />
//                     </Layout.Section>
//                 )}*/}

//                 {/*<ChatLauncher src="https://safeapp-support-widget-prod.vercel.app" />*/}
//             </Layout>
//         </Page>
//     )
// }
