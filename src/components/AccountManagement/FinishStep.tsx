import React from 'react';
import { BlockStack, Button, ButtonGroup } from '@shopify/polaris';
import type { AccountManagementStore } from '../../types/AccountManagement.types';
import {
  ExternalIcon,
} from '@shopify/polaris-icons';

const FinishStep: React.FC<AccountManagementStore> = ({ navigation, setters }) => {
  const onContinue = () => setters.setStep('dashboard');
  
  return (
    <BlockStack gap="500" align="center" inlineAlign="center">
      <p><b>Done!</b> Click the button below to go straight to your SafeApp dashboard.</p>
      <ButtonGroup>
        <Button variant="primary" tone="success" onClick={onContinue}>
          Continue here
        </Button>
        <Button variant="primary" icon={ExternalIcon} onClick={navigation.goToSafeApp}>
          Open Web App
        </Button>
      </ButtonGroup>
    </BlockStack>
  );
};

export default FinishStep;
