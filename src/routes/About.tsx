import { Page, Text, Card, InlineGrid } from "@shopify/polaris";
import { useNavigate } from "react-router-dom";
import "./About.css";

const AboutPage = () => {
  const navigate = useNavigate();

  return (
    <Page
      title="About"
      backAction={{
        content: "Shop Information",
        onAction: () => navigate("/"),
      }}
    >
      <div style={{marginBottom: "15px"}}>
        <Text variant="bodyMd" as="p">
          Disputer by Safe App helps you automatically respond to chargebacks that would otherwise consume your valuable time. Disputer's more than just a pretty auto responder. With advanced health score algorithms and analytics, we keep you one step ahead of a disaster.
        </Text>
      </div>

      <InlineGrid columns={3} gap="400">
            <Card padding="400" >
                <p className="card-text-heading__about">Connect your Shopify store. </p>
                <Text variant="bodyMd" as="p">
                  Chargeback responses automated from day one. Once connected, Disputer starts preparing and sending responses on your behalf.
                </Text>
            </Card>
            <Card padding="400">
                <p className="card-text-heading__about">Health score monitoring. </p>
                <Text variant="bodyMd" as="p">
                  Understand your store's health from the banks' point of view, so you can act before issues become critical.
                </Text>
            </Card>
            <Card padding="400">
                <p className="card-text-heading__about">Real time Analytics. </p>
                <Text variant="bodyMd" as="p">
                  Stay in the know as it happens. Track chargebacks, responses, and outcomes in one place.
                </Text>
            </Card>
      </InlineGrid>
    
    </Page>
  );
}

export default AboutPage;
