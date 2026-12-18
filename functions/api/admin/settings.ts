import { getSettings, saveSettings } from "../../../lib/db";

function sanitizeSettings(settings: any) {
  return {
    ...settings,
    monnify: {
      enabled: Boolean(settings?.monnify?.enabled),
      baseUrl: settings?.monnify?.baseUrl || "https://api.monnify.com",
      apiKey: "",
      secretKey: "",
      contractCode: "",
      configured: Boolean(
        settings?.monnify?.apiKey &&
          settings?.monnify?.secretKey &&
          settings?.monnify?.contractCode
      ),
    },
  };
}

export const onRequestGet = async (context: any) => {
  try {
    const settings = await getSettings(context.env);
    return Response.json({ success: true, data: sanitizeSettings(settings) });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
};

export const onRequestPut = async (context: any) => {
  try {
    const body: any = await context.request.json();
    const updated = await saveSettings(body, context.env);
    return Response.json({
      success: true,
      message: "Settings saved successfully",
      data: sanitizeSettings(updated),
    });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
};
