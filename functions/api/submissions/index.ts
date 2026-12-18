import { getSubmissionsWithSource, createSubmission, getSettings } from "../../../lib/db";
import { generateTrackingId, validateServiceCode } from "../../../lib/utils";
import { Submission, ServiceType } from "../../../lib/types";

export const onRequestGet = async (context: any) => {
  try {
    const url = new URL(context.request.url);
    const service = url.searchParams.get("service");
    const status = url.searchParams.get("status");
    const search = url.searchParams.get("search");

    let { items, source } = await getSubmissionsWithSource(context.env);

    if (service && service !== "ALL") {
      items = items.filter((s) => s.serviceType === service);
    }
    if (status && status !== "ALL") {
      items = items.filter((s) => s.status === status);
    }
    if (search) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        (s) =>
          s.trackingId.toLowerCase().includes(q) ||
          s.identifierCode.toLowerCase().includes(q) ||
          s.applicantName.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.phone.includes(q)
      );
    }

    return Response.json({ success: true, count: items.length, source, data: items });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
};

export const onRequestPost = async (context: any) => {
  try {
    const body: any = await context.request.json();
    const {
      serviceType,
      identifierCode,
      applicantName,
      email,
      phone,
      state,
      lga,
      modificationType,
      additionalNotes,
      dobModificationData,
      phoneModificationData,
      nameModificationData,
    } = body;

    if (!serviceType || !identifierCode) {
      return Response.json(
        { success: false, message: "Missing required fields: Service Type and Identifier Code." },
        { status: 400 }
      );
    }

    const validServices: ServiceType[] = [
      "VERIFICATION",
      "IPE",
      "MOD_IPE",
      "VALIDATION",
      "MOD_VALIDATION",
      "MODIFICATION",
    ];
    if (!validServices.includes(serviceType)) {
      return Response.json(
        {
          success: false,
          message:
            "Invalid service type. Must be VERIFICATION, IPE, MOD_IPE, VALIDATION, MOD_VALIDATION, or MODIFICATION.",
        },
        { status: 400 }
      );
    }

    const validationResult = validateServiceCode(serviceType, identifierCode);
    if (!validationResult.isValid) {
      return Response.json(
        { success: false, message: validationResult.message },
        { status: 422 }
      );
    }

    const settings = await getSettings(context.env);
    let price = 150;
    if (serviceType === "VERIFICATION") price = settings.rates.verification ?? 150;
    else if (serviceType === "IPE") price = settings.rates.ipe ?? 550;
    else if (serviceType === "MOD_IPE") price = settings.rates.modIpe ?? 2000;
    else if (serviceType === "VALIDATION") price = settings.rates.validation ?? 1000;
    else if (serviceType === "MOD_VALIDATION") price = settings.rates.modValidation ?? 1500;
    else if (serviceType === "MODIFICATION") {
      if (modificationType === "Date of Birth" || modificationType === "DOB above 5 years") {
        price = 53000;
      } else if (modificationType === "Phone Number Update" || modificationType === "Name Correction") {
        price = 6500;
      } else {
        price = settings.rates.modification ?? 6500;
      }
    }

    const trackingId = generateTrackingId(serviceType);
    const sanitizedCode = validationResult.sanitized;
    const nameFromModification = nameModificationData
      ? `${nameModificationData.newSurname || ""} ${nameModificationData.newFirstName || ""} ${nameModificationData.newMiddleName || ""}`.trim()
      : "";
    const finalName = nameFromModification || applicantName?.trim() || `Client (${sanitizedCode})`;
    const finalEmail = nameModificationData?.newEmail?.trim().toLowerCase() ||
      phoneModificationData?.newEmail?.trim().toLowerCase() ||
      email?.trim().toLowerCase() ||
      `agent@instantipesubmit.com.ng`;
    const finalPhone = phoneModificationData?.newPhoneNumber?.trim() || phone?.trim() || `N/A`;

    // If DOB, Phone, or Name modification data is provided, serialize it into additional_notes as structured JSON
    let finalNotes = additionalNotes?.trim() || "";
    if (dobModificationData && typeof dobModificationData === "object") {
      finalNotes = JSON.stringify({ _type: "DOB_MODIFICATION_FORM", ...dobModificationData });
    } else if (phoneModificationData && typeof phoneModificationData === "object") {
      finalNotes = JSON.stringify({ _type: "PHONE_MODIFICATION_FORM", ...phoneModificationData });
    } else if (nameModificationData && typeof nameModificationData === "object") {
      finalNotes = JSON.stringify({ _type: "NAME_MODIFICATION_FORM", ...nameModificationData });
    }

    const newSubmission: Submission = {
      id: "sub_" + Math.random().toString(36).substring(2, 10),
      trackingId,
      serviceType,
      identifierCode: sanitizedCode,
      applicantName: finalName,
      email: finalEmail,
      phone: finalPhone,
      state: state?.trim() || "",
      lga: lga?.trim() || "",
      modificationType: modificationType?.trim() || "",
      additionalNotes: finalNotes,
      amount: price,
      paymentStatus: "UNPAID",
      status: "PENDING_PAYMENT",
      adminAccepted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const created = await createSubmission(newSubmission, context.env);
    return Response.json({ success: true, data: created }, { status: 201 });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
};

