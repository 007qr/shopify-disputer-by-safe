export const useConstants = () => {
    // const IS_TEST = true;
    // const TEST_EMAIL = 'alt.yo-7epnoz7@yopmail.com';
    const SHOPIFY_PROVIDER_ID = '8cc622a4-944a-46b8-be5d-095f4e35ba61';
  
    const defaultHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
  
    return {
      // IS_TEST,
      // TEST_EMAIL,
      SHOPIFY_PROVIDER_ID,
      defaultHeaders
    }
  }
  