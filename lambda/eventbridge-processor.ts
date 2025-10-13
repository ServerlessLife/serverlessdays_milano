import { EventBridgeEvent, EventBridgeHandler } from "aws-lambda";

// Define custom event detail types
interface UserActionDetail {
  userId: string;
  action: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

interface SystemEventDetail {
  eventType: string;
  resource: string;
  status: string;
  metadata?: Record<string, any>;
}

type CustomEventDetail = UserActionDetail | SystemEventDetail;

export const handler: EventBridgeHandler<
  "UserAction" | "SystemEvent",
  CustomEventDetail,
  void
> = async (
  event: EventBridgeEvent<"UserAction" | "SystemEvent", CustomEventDetail>
) => {
  console.log("Processing EventBridge event:", JSON.stringify(event, null, 2));

  try {
    const { "detail-type": detailType, detail, source, time } = event;

    console.log(`Event Type: ${detailType}`);
    console.log(`Event Source: ${source}`);
    console.log(`Event Time: ${time}`);
    console.log(`Event Detail:`, detail);

    // Process based on event type
    switch (detailType) {
      case "UserAction":
        await handleUserAction(detail as UserActionDetail);
        break;
      case "SystemEvent":
        await handleSystemEvent(detail as SystemEventDetail);
        break;
      default:
        console.warn(`Unknown event type: ${detailType}`);
    }

    console.log("✅ Successfully processed EventBridge event");
  } catch (error) {
    console.error("❌ Failed to process EventBridge event:", error);
    throw error; // Re-throw to send to DLQ
  }
};

async function handleUserAction(detail: UserActionDetail): Promise<void> {
  console.log("👤 Processing user action:", {
    userId: detail.userId,
    action: detail.action,
    timestamp: detail.timestamp,
  });

  // Add your business logic here
  // For example:
  // - Log user activity
  // - Update analytics
  // - Trigger notifications
  // - Update user profile

  if (detail.action === "login") {
    console.log("🔐 User logged in:", detail.userId);
  } else if (detail.action === "purchase") {
    console.log("💰 User made a purchase:", detail.userId);
  }

  // Simulate async processing
  await new Promise((resolve) => setTimeout(resolve, 100));
}

async function handleSystemEvent(detail: SystemEventDetail): Promise<void> {
  console.log("⚙️ Processing system event:", {
    eventType: detail.eventType,
    resource: detail.resource,
    status: detail.status,
  });

  // Add your business logic here
  // For example:
  // - Monitor system health
  // - Alert on failures
  // - Update dashboards
  // - Trigger automated recovery

  if (detail.status === "error") {
    console.error("🚨 System error detected:", detail.eventType);
  } else if (detail.status === "success") {
    console.log("✅ System event completed successfully:", detail.eventType);
  }

  // Simulate async processing
  await new Promise((resolve) => setTimeout(resolve, 100));
}
