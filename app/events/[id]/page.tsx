"use client";

import toast from "react-hot-toast";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

async function urlToImage(url: string) {

    const response = await fetch(url);

    const blob = await response.blob();

    const data = await new Promise<string>((resolve) => {

        const reader = new FileReader();

        reader.onloadend = () => resolve(reader.result as string);

        reader.readAsDataURL(blob);

    });

    return {

        data,

        format: blob.type.includes("png")
            ? "PNG"
            : "JPEG",

    };

}

async function getImageDimensions(src: string) {
  return new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      resolve({
        width: img.width,
        height: img.height,
      });
    };

    img.onerror = reject;

    img.src = src;
  });
}

function formatPHDate(dateString: string) {
  return new Date(dateString).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

interface Event {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  location: string;
  join_code: string;
  start_time: string;
  end_time: string;
}

export default function EventPage() {
  const router = useRouter();
  const params = useParams();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState("");

  const [showAddProduct, setShowAddProduct] = useState(false);

  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [productImages, setProductImages] = useState<File[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [participants, setParticipants] = useState<any[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [showRequestModal, setShowRequestModal] =
  useState(false);

  const [selectedProduct, setSelectedProduct] =
    useState<any>(null);

  const [requestQty, setRequestQty] =
    useState("1");

  const [requestNotes, setRequestNotes] =
    useState("");

  const [requests, setRequests] = useState<any[]>([]);
  const [showRequests, setShowRequests] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("");
  const [historyStatus, setHistoryStatus] = useState("all");
  const [fullName, setFullName] = useState("");
  const [myRequests, setMyRequests] =
  useState<any[]>([]);

  const [showRejectModal, setShowRejectModal] =
  useState(false);

  const [rejectReason, setRejectReason] =
  useState("");

  const [selectedRejectRequest, setSelectedRejectRequest] =
  useState<any>(null);

  const [showMyRequests, setShowMyRequests] =
  useState(false);

  const [uploading, setUploading] = useState(false);
  const [previewImage,setPreviewImage]=
  useState<string|null>(null);


  function getEventStatus(
    startTime: string,
    endTime: string
  ) {
    const now = new Date();
    const start = new Date(startTime);
    const end = new Date(endTime);

    if (now < start) return "Upcoming";
    if (now > end) return "Closed";

    return "Active";
  }

  function getCountdown(endTime: string) {
    const now = new Date().getTime();
    const end = new Date(endTime).getTime();

    const diff = end - now;

    if (diff <= 0) return "Event Ended";

    const days = Math.floor(
      diff / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
      (diff % (1000 * 60 * 60 * 24)) /
      (1000 * 60 * 60)
    );

    const minutes = Math.floor(
      (diff % (1000 * 60 * 60)) /
      (1000 * 60)
    );

    const seconds = Math.floor(
      (diff % (1000 * 60)) / 1000
    );

    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
  }

async function loadParticipants(eventId: string) {
  const { data } = await supabase
    .from("participants")
    .select("*")
    .eq("event_id", eventId);

  setParticipants(data || []);
}

async function loadRequests(eventId: string) {

  const { data, error } = await supabase
    .from("product_requests")
    .select(`
      *,
      products (
        name,
        price
      )
    `)
    .eq("event_id", eventId)
    .eq("status", "pending");

  if (error) {
    console.error(error);
    return;
  }

  // fetch requester names
  const enrichedRequests = await Promise.all(
    (data || []).map(async (request) => {

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", request.requester_id)
        .single();

      return {
        ...request,
        requester_name:
          profile?.full_name || "Unknown User",
      };
    })
  );

  setRequests(enrichedRequests);
}

async function loadHistory(eventId: string) {

  const { data, error } = await supabase
    .from("product_requests")
    .select(`
      *,
      products(
        name,
        price,
        image1,
        image2,
        image3
      )
    `)
    .eq("event_id", eventId)
    .neq("status", "pending")
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error(error);
    return;
  }

  const enriched = await Promise.all(
    (data || []).map(async (request) => {

      const { data: profile } =
        await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", request.requester_id)
          .single();

      return {
        ...request,
        requester_name:
          profile?.full_name || "Unknown",
      };
    })
  );

  setHistory(enriched);
}

async function loadMyRequests(
  eventId: string,
  userId: string
) {

  const { data, error } = await supabase
    .from("product_requests")
    .select(`
      *,
      products(
        name,
        price,
        image1,
        image2,
        image3
      )
    `)
    .eq("event_id", eventId)
    .eq("requester_id", userId)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error(error);
    return;
  }

  setMyRequests(data || []);
}

async function handleAddProduct() {
  if (!isOwner) {
  toast.error("Only the event owner can add products.");
  return;
}
  
 if (!event) return;


  if (!productPrice || Number(productPrice) <= 0) {
    toast.error("Price must be greater than 0.");
    return;
  }

  setUploading(true);
  try {

    let imageUrls = ["", "", ""];

    for (let i = 0; i < productImages.length; i++) {

      const file = productImages[i];

      const fileName =
        `${event.id}-${Date.now()}-${i}`;

      const { error: uploadError } =
        await supabase.storage
          .from("product-images")
          .upload(fileName, file);

      if (uploadError) {
        toast.error(uploadError.message);
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage
        .from("product-images")
        .getPublicUrl(fileName);

      imageUrls[i] = publicUrl;
    }

    const nextItemName = `Item ${products.length + 1}`;

    const { error } = await supabase
      .from("products")
      .insert({
          event_id: event.id,
          name: nextItemName,
          price: Number(productPrice),

          image1: imageUrls[0],
          image2: imageUrls[1],
          image3: imageUrls[2],
      });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Product added!");

    await loadProducts(event.id);

    setProductPrice("");
    setProductImages([]);

    setShowAddProduct(false);

  } catch(error){

        console.log(error);

        toast.error("Failed to upload product.");

    }
    finally{

        setUploading(false);

    }
}

async function handleDeleteProduct(productId: string) {
  if (!isOwner) {
  toast.error("Only the event owner can remove products.");
  return;
}
  
  console.log("Deleting:", productId);
 
  const result = await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .select();

  console.log("DELETE RESULT:", result);

  if (result.error) {
    toast.error(result.error.message);
    return;
  }

  await loadProducts(event!.id);
  setSelectedProduct(null);
  setShowRequestModal(false);

  toast.success("Product removed.");
}

async function handleRequestProduct() {

  if (!selectedProduct) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    toast.error("Login required.");
    return;
  }

  const { data: existingRequest } =
  await supabase
    .from("product_requests")
    .select("id")
    .eq("product_id", selectedProduct.id)
    .eq("requester_id", user.id)
    .eq("status", "pending")
    .maybeSingle();

if (existingRequest) {
  toast.error(
    "You already have a pending request for this item."
  );
  return;
}

  const { error } = await supabase
    .from("product_requests")
    .insert({
      event_id: event?.id,
      product_id: selectedProduct.id,
      requester_id: user.id,
      quantity_requested: Number(requestQty),
      notes: requestNotes,
      status: "pending",
    });

  if (error) {
    toast.error(error.message);
    return;
  }

  toast.success("Request submitted!");

  setRequestQty("1");
  setRequestNotes("");
  setSelectedProduct(null);
  setShowRequestModal(false);
}

async function handleRejectRequest() {

  if (!selectedRejectRequest)
    return;

  const { error } =
    await supabase
      .from("product_requests")
      .update({
        status: "rejected",
        rejection_reason:
          rejectReason,
      })
      .eq(
        "id",
        selectedRejectRequest.id
      );

  if (error) {
    toast.error(error.message);
    return;
  }

  setShowRejectModal(false);

  setRejectReason("");

  setSelectedRejectRequest(null);

  if (event) {
    await loadRequests(event.id);
    await loadHistory(event.id);
    await loadMyRequests(
      event.id,
      currentUserId
    );
  }
}

async function handleApproveRequest(request: any) {

  const { error } = await supabase
    .from("product_requests")
    .update({
      status: "approved",
    })
    .eq("id", request.id);

  if (error) {
    toast.error(error.message);
    return;
  }

  if (event) {
    await loadRequests(event.id);
    await loadHistory(event.id);
    await loadMyRequests(event.id, currentUserId);
  }

  toast.success("Request approved!");
}


async function exportPdf() {
  if (!event) {
    toast.error("Event not loaded.");
    return;
  }

  if (!historyFilter.trim()) {
    toast.error("Please search for a customer before exporting.");
    return;
  }

  const approvedItems = filteredHistory.filter(
    (item) => item.status === "approved"
  );

  if (approvedItems.length === 0) {
    toast.error("No approved transactions found.");
    return;
  }

  const jsPDF = require("jspdf").jsPDF;
  const doc = new jsPDF();

  let y = 20;

  // ===========================
  // Header
  // ===========================

  doc.setFontSize(24);
  doc.setTextColor(152, 169, 74);
  doc.text("PasaBuy PH - Seller Copy ", 20, y);

  doc.setTextColor(0, 0, 0);
  y += 15;

  doc.setFontSize(12);

  doc.text(`Event: ${event.title}`, 20, y);
  y += 8;

  doc.text(
    `Event Start: ${new Date(event.start_time).toLocaleDateString()}`,
    20,
    y
  );
  y += 8;

  doc.text(
    `Event End: ${new Date(event.end_time).toLocaleDateString()}`,
    20,
    y
  );
  y += 8;

  doc.text(`Customer: ${historyFilter}`, 20, y);
  y += 8;

  doc.text(`Prepared By: ${fullName}`, 20, y);
  y += 15;

  // ===========================
  // Table Header
  // ===========================

  doc.setFillColor(152, 169, 74);
  doc.rect(20, y, 170, 8, "F");

  doc.setTextColor(255, 255, 255);

  doc.text("Photo", 22, y + 5);
  doc.text("Item", 45, y + 5);
  doc.text("Qty", 105, y + 5);
  doc.text("Amount", 150, y + 5);

  doc.setTextColor(0, 0, 0);

  y += 15;

  // ===========================
  // Group Products
  // ===========================

  const groupedItems: any = {};

  approvedItems.forEach((item) => {

    const name = item.products?.name;

    if (!groupedItems[name]) {

      groupedItems[name] = {

        qty: 0,

        price: Number(item.products?.price || 0),

        image:
          item.products?.image1 ||
          item.products?.image2 ||
          item.products?.image3 ||
          null,

      };

    }

    groupedItems[name].qty += Number(
      item.quantity_requested || 0
    );

  });

  // ===========================
  // Items
  // ===========================

  let grandTotal = 0;

  for (const [name, data] of Object.entries(groupedItems) as any) {

    const total = data.qty * data.price;

    grandTotal += total;

    // Draw image
    if (data.image) {

      try {
      const img = await urlToImage(data.image);

      const size = await getImageDimensions(data.image);

      const boxSize = 28;

      const ratio = size.width / size.height;

      let drawWidth = boxSize;
      let drawHeight = boxSize;

      if (ratio > 1) {
          drawHeight = boxSize / ratio;
      } else {
          drawWidth = boxSize * ratio;
      }

      const offsetX = (boxSize - drawWidth) / 2;
      const offsetY = (boxSize - drawHeight) / 2;

      doc.rect(20, y, boxSize, boxSize);

      const cellX = 20;
      const cellY = y;
      const cellSize = 20;


      doc.addImage(
          img.data,
          undefined,
          cellX + offsetX,
          cellY + offsetY,
          drawWidth,
          drawHeight
      );

      doc.text(String(name), 50, cellY + 10);
      doc.text(String(data.qty), 110, cellY + 10);
      doc.text(`PHP ${total.toFixed(2)}`, 155, cellY + 10);

      y += 24;
      } catch (err) {

        console.log("Image failed:", err);

      }

    }


    y += 22;

  }

  // ===========================
  // Total
  // ===========================

  doc.setFillColor(240, 240, 240);

  doc.rect(120, y, 70, 12, "F");

  doc.setFontSize(14);

  doc.text("TOTAL", 125, y + 8);

  doc.text(
    `PHP ${grandTotal.toFixed(2)}`,
    155,
    y + 8
  );

  y += 25;

  doc.setFontSize(10);
  doc.setTextColor(120);

  doc.text(
    "Generated by PasaBuy PH",
    20,
    y
  );

  doc.save(
    `pasabuy-${historyFilter}-${event.title}.pdf`
  );

  toast.success("PDF exported successfully!");
}

async function exportMyRequestsPdf() {

  if (!event) {
    toast.error("Event not loaded.");
    return;
  }

  const approvedItems = myRequests.filter(
    (item) => item.status === "approved"
  );

  if (approvedItems.length === 0) {
    toast.error("No approved requests found.");
    return;
  }

  const jsPDF = require("jspdf").jsPDF;
  const doc = new jsPDF();

  let y = 20;

  // ===========================
  // Header
  // ===========================

  doc.setFontSize(24);
  doc.setTextColor(152, 169, 74);
  doc.text("PasaBuy PH - Customer Copy", 20, y);

  doc.setTextColor(0, 0, 0);

  y += 15;

  doc.setFontSize(12);

  doc.text(`Event: ${event.title}`, 20, y);
  y += 8;

  doc.text(
    `Event Start: ${new Date(event.start_time).toLocaleDateString()}`,
    20,
    y
  );

  y += 8;

  doc.text(
    `Event End: ${new Date(event.end_time).toLocaleDateString()}`,
    20,
    y
  );

  y += 8;

  doc.text(`Customer: ${fullName}`, 20, y);
  y += 8;

  doc.text(`Prepared By: ${fullName}`, 20, y);

  y += 15;

  // ===========================
  // Table Header
  // ===========================

  doc.setFillColor(152, 169, 74);

  doc.rect(20, y, 170, 8, "F");

  doc.setTextColor(255, 255, 255);

  doc.text("Photo", 22, y + 5);
  doc.text("Item", 50, y + 5);
  doc.text("Qty", 110, y + 5);
  doc.text("Amount", 155, y + 5);

  doc.setTextColor(0, 0, 0);

  y += 15;

  // ===========================
  // Group Products
  // ===========================

  const groupedItems: any = {};

  approvedItems.forEach((item) => {

    const name = item.products?.name;

    if (!groupedItems[name]) {

      groupedItems[name] = {

        qty: 0,

        price: Number(item.products?.price || 0),

        image:
          item.products?.image1 ||
          item.products?.image2 ||
          item.products?.image3 ||
          null,

      };

    }

    groupedItems[name].qty += Number(
      item.quantity_requested || 0
    );

  });

  // ===========================
  // Items
  // ===========================

  let grandTotal = 0;

  for (const [name, data] of Object.entries(groupedItems) as any) {

    const total = data.qty * data.price;

    grandTotal += total;

    if (data.image) {

      try {

        const img = await urlToImage(data.image);

        const size = await getImageDimensions(data.image);

        const boxSize = 28;

        const ratio = size.width / size.height;

        let drawWidth = boxSize;
        let drawHeight = boxSize;

        if (ratio > 1) {

          drawHeight = boxSize / ratio;

        } else {

          drawWidth = boxSize * ratio;

        }

        const offsetX = (boxSize - drawWidth) / 2;
        const offsetY = (boxSize - drawHeight) / 2;

        const cellX = 20;
        const cellY = y;

        doc.rect(cellX, cellY, boxSize, boxSize);

        doc.addImage(
          img.data,
          undefined,
          cellX + offsetX,
          cellY + offsetY,
          drawWidth,
          drawHeight
        );

        doc.text(String(name), 55, cellY + 12);

        doc.text(String(data.qty), 110, cellY + 12);

        doc.text(
          `PHP ${total.toFixed(2)}`,
          155,
          cellY + 12
        );

      } catch (err) {

        console.log(err);

      }

    }

    y += 30;

    // Auto page break

    if (y > 260) {

      doc.addPage();

      y = 20;

    }

  }

  // ===========================
  // Total
  // ===========================

  doc.setFillColor(240, 240, 240);

  doc.rect(120, y, 70, 12, "F");

  doc.setFontSize(14);

  doc.text("TOTAL", 125, y + 8);

  doc.text(
    `PHP ${grandTotal.toFixed(2)}`,
    155,
    y + 8
  );

  y += 22;

  doc.setFontSize(10);

  doc.setTextColor(120);

  doc.text(
    "Generated by PasaBuy PH",
    20,
    y
  );

  doc.save(
    `my-requests-${event.title}.pdf`
  );

  toast.success("PDF exported successfully!");

}


  async function loadProducts(eventId: string) {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    return;
  }

  setProducts(data || []);
}

    useEffect(() => {
      async function loadEvent() {
        const { data, error } = await supabase
          .from("events")
          .select("*")
          .eq("id", params.id)
          .single();

        if (error) {
          console.error(error);
          toast.error("Event not found.");
          router.push("/dashboard");
          return;
        }

          const {
          data: { user },
          } = await supabase.auth.getUser();

          if (user) {

            setCurrentUserId(user.id);

            const { data: profile } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("id", user.id)
              .single();

            if (profile) {
              setFullName(profile.full_name);
            }
          }

          if (user) {
          setCurrentUserId(user.id);
          }

          setEvent(data);

          await loadProducts(data.id);
          await loadParticipants(data.id);
          await loadRequests(data.id);
          await loadHistory(data.id);

          if (user) {
            await loadMyRequests(
              data.id,
              user.id
            );
  }

          setLoading(false);
              }

      loadEvent();
    }, [params.id, router]);

  useEffect(() => {

    if (!event) return;

    const channel = supabase
      .channel(`event-${event.id}`)

      // Products
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
          filter: `event_id=eq.${event.id}`,
        },
        (payload) => {
          console.log("Realtime Product:", payload);
          loadProducts(event.id);
        }
      )

      // Requests
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "product_requests",
          filter: `event_id=eq.${event.id}`,
        },
        () => {

          loadRequests(event.id);

          loadHistory(event.id);

          if (currentUserId) {
            loadMyRequests(event.id, currentUserId);
          }

        }
      )

      // Participants
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "participants",
          filter: `event_id=eq.${event.id}`,
        },
        () => {

          loadParticipants(event.id);

        }
      )

      .subscribe();

    return () => {

      supabase.removeChannel(channel);

    };

  }, [event, currentUserId]);

  useEffect(() => {
    if (!event) return;

    const interval = setInterval(() => {
      setCountdown(
        getCountdown(event.end_time)
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [event]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F5F5F0] flex justify-center items-center">
        <p className="text-lg text-gray-600">
          Loading Event...
        </p>
      </main>
    );
  }

  if (!event) {
    return null;
  }

  const status = getEventStatus(
    event.start_time,
    event.end_time
  );

  const isOwner =
    event.creator_id === currentUserId;

  const filteredHistory = history.filter((item) => {

    const nameMatch =
      item.requester_name
        ?.toLowerCase()
        .includes(
          historyFilter.toLowerCase()
        );

    const statusMatch =
      historyStatus === "all" ||
      item.status === historyStatus;

    return nameMatch && statusMatch;

  });

  const approvedCount =
  filteredHistory.filter(
    (item) => item.status === "approved"
  ).length;

const rejectedCount =
  filteredHistory.filter(
    (item) => item.status === "rejected"
  ).length;

const totalRevenue =
  filteredHistory
    .filter(
      (item) => item.status === "approved"
    )
    .reduce((sum, item) => {

      return (
        sum +
        Number(item.products?.price || 0) *
        Number(item.quantity_requested || 0)
      );

    }, 0);

const myRequestCount =
  myRequests.filter(
    (r) =>
      r.status === "pending" ||
      r.status === "approved"
  ).length;

  return (
    <main className="min-h-screen bg-[#F5F5F0] p-8">

      <button
        onClick={() => router.push("/dashboard")}
        className="mb-6 text-[#98A94A] font-semibold hover:underline"
      >
        ← Back to Dashboard
      </button>

      <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow-sm p-8">

          <div className="flex justify-between items-center">

            <h1 className="text-5xl font-bold text-[#98A94A]">
              {event.title}
            </h1>

            {isOwner && (

              <div className="flex gap-2">

                <button
                  onClick={() => setShowRequests(true)}
                  className="relative bg-white border rounded-xl px-4 py-3 text-2xl"
                >
                  🔔

                  {requests.length > 0 && (
                    <span
                      className="
                        absolute
                        -top-2
                        -right-2
                        bg-red-500
                        text-white
                        text-xs
                        rounded-full
                        px-2
                      "
                    >
                      {requests.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setShowHistory(true)}
                  className="bg-white border rounded-xl px-4 py-3 text-2xl"
                >
                  📜
                </button>

              </div>

            )}

            {!isOwner && (

              <button
                  onClick={() =>
                    setShowMyRequests(true)
                  }
                  className="
                    relative
                    bg-white
                    border
                    rounded-xl
                    px-4 py-3
                    text-2xl
                  "
                >

                  📦

                  {myRequestCount > 0 && (

                    <span
                      className="
                        absolute
                        -top-2
                        -right-2
                        bg-blue-500
                        text-white
                        text-xs
                        rounded-full
                        px-2
                        py-0.5
                      "
                    >
                      {myRequestCount}
                    </span>

                  )}

                </button>
            )}

          </div>

        <div className="mt-4 space-y-2 text-lg text-gray-700">
          <p>📍 {event.location}</p>
          <p>🔑 Event Code: {isOwner ? event.join_code : "Hidden"}</p>
        </div>

        <div className="mt-6">
          <h2 className="font-semibold text-gray-800 mb-2">
            Description
          </h2>

          <p className="text-gray-700">
            {event.description ||
              "No description provided."}
          </p>
        </div>

        {/* Event Summary */}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-8">

          <div className="bg-[#F5F5F0] border rounded-xl p-5">
            <h3 className="font-semibold text-gray-700">
              Participants
            </h3>

            <p className="text-3xl font-bold text-[#98A94A] mt-2">
            {participants.length}
            </p>
          </div>

          <div className="bg-[#F5F5F0] border rounded-xl p-5">
            <h3 className="font-semibold text-gray-700">
              Products
            </h3>

            <p className="text-3xl font-bold text-[#98A94A] mt-2">
            {products.length}
            </p>
          </div>

          <div className="bg-[#F5F5F0] border rounded-xl p-5">
            <h3 className="font-semibold text-gray-700">
              Status
            </h3>

            <p
              className={`text-xl font-bold mt-2 ${
                status === "Active"
                  ? "text-green-600"
                  : status === "Upcoming"
                  ? "text-yellow-600"
                  : "text-red-600"
              }`}
            >
              {status}
            </p>
          </div>

          <div className="bg-[#F5F5F0] border rounded-xl p-5">
            <h3 className="font-semibold text-gray-700">
              Countdown
            </h3>

            <p className="text-lg font-bold text-red-600 mt-2">
              {status === "Active"
                ? countdown
                : status === "Upcoming"
                ? "Not Started"
                : "Ended"}
            </p>
          </div>

        </div>

        {/* Dates */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">

          <div className="bg-[#F5F5F0] border rounded-xl p-5">
            <h3 className="font-semibold text-gray-700">
              Start Date
            </h3>

            <p className="text-black mt-2">
            {formatPHDate(event.start_time)}
            </p>
          </div>

          <div className="bg-[#F5F5F0] border rounded-xl p-5">
            <h3 className="font-semibold text-gray-700">
              End Date
            </h3>

            <p className="text-black mt-2">
            {formatPHDate(event.end_time)}
            </p>
          </div>

        </div>

        {/* Products */}

        <div className="mt-12 border-t pt-8">

          <div className="flex justify-between items-center">

            <div>
              <h2 className="text-3xl font-bold text-gray-800">
                Products
              </h2>

              <p className="text-gray-500 mt-1">
                Products available in this event.
              </p>
            </div>

            <button
            disabled={status !== "Active" || !isOwner}
            onClick={() => setShowAddProduct(true)}
            className="bg-[#98A94A] hover:opacity-90 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-50"
            >
            {!isOwner
                ? "View Only"
                : status === "Upcoming"
                ? "Event Not Started"
                : status === "Closed"
                ? "Event Closed"
                : "Add Product"}
            </button>

          </div>

            <div className="mt-8">

            {products.length === 0 ? (

                <div className="bg-[#F5F5F0] border rounded-xl p-8 text-center">
                <p className="text-gray-500">
                    No products added yet.
                </p>
                </div>

            ) : (

                <div className="space-y-4">

                {products.map((product) => (

                    <div
                    key={product.id}
                    className="bg-[#F5F5F0] border rounded-xl p-5"
                    >

                    <div className="flex justify-between">

                        <div>

                        {(
                            product.image1 ||
                            product.image2 ||
                            product.image3
                            ) && (

                            <div className="flex gap-2 overflow-x-auto mb-3">

                            {product.image1 && (
                                <img
                                  src={product.image1}
                                  alt=""
                                  onClick={() =>
                                    setPreviewImage(product.image1)
                                  }
                                  className="w-24 h-24 object-cover rounded-lg border cursor-pointer"
                                />
                            )}

                            {product.image2 && (
                                <img
                                  src={product.image2}
                                  alt=""
                                  onClick={() =>
                                    setPreviewImage(product.image2)
                                  }
                                  className="w-24 h-24 object-cover rounded-lg border cursor-pointer"
                                />
                            )}

                            {product.image3 && (
                                <img
                                  src={product.image3}
                                  alt=""
                                  onClick={() =>
                                    setPreviewImage(product.image3)
                                  }
                                  className="w-24 h-24 object-cover rounded-lg border cursor-pointer"
                                />
                            )}

                            </div>

                            )}

                        <h3 className="font-bold text-xl text-gray-800">
                            {product.name}
                        </h3>

                        <p className="text-gray-500 mt-1">
                            {product.description}
                        </p>

                        {isOwner && (
                            <button
                                onClick={() => {
                                console.log("PRODUCT OBJECT:", product);
                                handleDeleteProduct(product.id);
                                }}
                                
                                className="mt-3 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
                            >
                                Remove Product
                            </button>
                            )}

                          {!isOwner && (

                        <button
                            onClick={() => {
                                setSelectedProduct(product);
                                setShowRequestModal(true);
                            }}
                            className="
                                mt-3
                                px-4 py-2
                                rounded-lg
                                text-white
                                bg-[#98A94A]
                                hover:opacity-90
                            "
                        >
                            Mine
                        </button>

                          )}

                        </div>

                        <div className="text-right">

                        <p className="font-bold text-[#98A94A] text-xl">
                            ₱{Number(product.price).toFixed(2)}
                        </p>



                        </div>

                    </div>

                    </div>

                ))}

                </div>

            )}

            </div>

        </div>

      </div>
        {uploading && (
          <div className="fixed inset-0 z-[999] bg-black/40 flex items-center justify-center">
            <div className="bg-white rounded-2xl p-8 shadow-xl text-center">
              <div className="animate-spin rounded-full h-14 w-14 border-4 border-[#98A94A] border-t-transparent mx-auto mb-5"></div>

              <h2 className="text-xl font-bold text-[#98A94A]">
                Uploading Product...
              </h2>

              <p className="text-gray-500 mt-2">
                Please wait. Do not close this window.
              </p>
            </div>
          </div>
        )}
    {showAddProduct && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">

            <div className="bg-white w-full max-w-lg rounded-2xl p-6">

            <h2 className="text-2xl font-bold text-[#98A94A] mb-4">
                Add Product
            </h2>

            <input
                type="number"
                value={productPrice}
                onChange={(e) => setProductPrice(e.target.value)}
                placeholder="Price"
                className="w-full border rounded-lg p-3 mb-3 text-black"
            />

            <label className="block mb-2 font-medium text-gray-700">
            Product Photos (Max 3)
            </label>

            <input
            id="product-images"
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            className="hidden"
            onChange={(e) => {
                const files = Array.from(
                e.target.files || []
                );

                setProductImages(prev=>{

                const merged=[

                ...prev,

                ...files

                ];

                return merged.slice(0,3);

                });

                e.target.value="";

                if (files.length > 3) {
                toast.error("Maximum 3 photos only.");
                return;
                }

            }}
            />

            <label
            htmlFor="product-images"
            className="cursor-pointer block text-center bg-[#98A94A] text-white rounded-lg p-3 mb-4"
            >
            📷 Add Photos
            </label>

            {productImages.length > 0 && (

            <div className="grid grid-cols-3 gap-2 mb-4">

                {productImages.map((image, index) => (

                <img
                    key={index}
                    src={URL.createObjectURL(image)}
                    alt="preview"
                    className="w-full h-24 object-cover rounded-lg border"
                />

                ))}

            </div>

                )}

            <div className="flex gap-3">

                <button
                disabled={uploading}
                onClick={() => setShowAddProduct(false)}
                className="flex-1 border border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg p-3 font-medium"
                >
                Cancel
                </button>

                <button
                  onClick={handleAddProduct}
                  disabled={uploading}
                  className={`
                    flex-1
                    rounded-lg
                    p-3
                    font-medium
                    text-white
                    transition
                    ${
                      uploading
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-[#98A94A] hover:opacity-90"
                    }
                  `}
                >
                  {uploading ? "Uploading..." : "Add Product"}
                </button>

            </div>

            </div>

        </div>
        )}
    {showRequestModal &&
      selectedProduct && (

      <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">

        <div className="bg-white rounded-2xl p-6 w-full max-w-md">

          <h2 className="text-2xl font-bold text-[#98A94A] mb-4">
            Request Product
          </h2>

          <h3 className="font-bold text-xl text-black">
            {selectedProduct.name}
          </h3>

          <p className="text-[#98A94A] font-bold text-lg">
            ₱{Number(selectedProduct.price).toFixed(2)}
          </p>

          <textarea
            value={requestNotes}
            onChange={(e) =>
              setRequestNotes(e.target.value)
            }
            placeholder="Notes..."
            rows={3}
            className="w-full border rounded-lg p-3 mb-4 text-black placeholder:text-gray-400"
          />

          <input
            type="number"
            min="1"
            value={requestQty}
            onChange={(e) =>
              setRequestQty(e.target.value)
            }
            className="w-full border rounded-lg p-3 mb-4 text-black"
          />

          <div className="flex gap-3">

            <button
              onClick={() => setShowRequestModal(false)}
              className="flex-1 border border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg p-3 font-medium"
            >
              Cancel
            </button>

            <button
              onClick={handleRequestProduct}
              className="flex-1 bg-[#98A94A] text-white rounded-lg p-3"
            >
              Request Item
            </button>

          </div>

        </div>

      </div>

      )}

    {showRequests && (

        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">

          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">

            <div className="flex justify-between items-center mb-6">

              <h2 className="text-2xl font-bold text-[#98A94A]">
                Product Requests
              </h2>

              <button
                onClick={() => setShowRequests(false)}
                className="text-gray-500 hover:text-black text-xl"
              >
                ✕
              </button>

            </div>

            {requests.length === 0 ? (

              <p className="text-gray-500">
                No pending requests.
              </p>

            ) : (

              <div className="space-y-4">

                {requests.map((request) => (

                  <div
                    key={request.id}
                    className="border rounded-xl p-4 bg-[#F5F5F0]">
                  
                    <p className="text-sm text-gray-500 mb-2">
                      Requested by:
                      <span className="font-semibold text-black">
                        {" "}
                        {request.requester_name}
                      </span>
                    </p>

                    <h3 className="font-bold text-xl text-black">
                      {request.products?.name}
                    </h3>

                    <p className="text-[#98A94A] font-semibold">
                      ₱{request.products?.price}
                    </p>

                    <p className="mt-2 text-black">
                      Quantity Requested:
                      <strong> {request.quantity_requested}</strong>
                    </p>

                    <p className="text-black">
                      Notes:
                      <strong>
                        {" "}
                        {request.notes || "No notes"}
                      </strong>
                    </p>

                    <p className="text-black">
                      Status:
                      <strong className="text-yellow-600">
                        {" "}
                        {request.status}
                      </strong>
                    </p>

                    <div className="flex gap-3 mt-4">

                      <button
                        onClick={() => handleApproveRequest(request)}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
                      >
                        Approve
                      </button>

                      <button
                        onClick={() => {

                          setSelectedRejectRequest(
                            request
                          );

                          setRejectReason("");

                          setShowRejectModal(true);

                        }}
                        className="
                          bg-red-600
                          hover:bg-red-700
                          text-white
                          px-4 py-2
                          rounded-lg
                        "
                      >
                        Reject
                      </button>

                    </div>
                  </div>

                ))}

              </div>

            )}

          </div>

        </div>

      )}

      {showHistory && (

        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">

          <div className="bg-white
              rounded-2xl
              p-6
              w-full
              max-w-2xl
              max-h-[80vh]
              overflow-y-auto">

            <div className="flex justify-between items-center mb-6">

              <h2 className="text-2xl font-bold text-[#98A94A]">
                Transaction History
              </h2>

              <div className="flex gap-2">

                <button
                  onClick={exportPdf}
                  className="
                    bg-[#98A94A]
                    hover:opacity-90
                    text-white
                    px-4 py-2
                    rounded-lg
                  "
                >
                  Export PDF
                </button>

                <button
                  onClick={() => setShowHistory(false)}
                  className="
                    text-gray-400
                    hover:text-red-500
                    text-3xl
                    font-light
                  "
                >
                  ×
                </button>

              </div>

            </div>

            <div className="flex gap-3 mb-6">

              <input
                type="text"
                placeholder="Search Consumer..."
                value={historyFilter}
                onChange={(e) =>
                  setHistoryFilter(e.target.value)
                }
                className="
                  flex-1
                  border
                  rounded-lg
                  p-2
                  text-black
                "
              />

              <select
                value={historyStatus}
                onChange={(e) =>
                  setHistoryStatus(e.target.value)
                }
                className="
                  border
                  rounded-lg
                  p-2
                  text-black
                "
              >
                <option value="all">
                  All Status
                </option>

                <option value="approved">
                  Approved
                </option>

                <option value="rejected">
                  Rejected
                </option>

              </select>

            </div>

            <div className="bg-[#F5F5F0] border rounded-xl p-4 mb-6">

              <h3 className="font-bold text-lg text-black mb-3">
                Summary
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                <div>
                  <p className="text-gray-500 text-sm">
                    Transactions
                  </p>

                  <p className="text-xl font-bold text-black">
                    {filteredHistory.length}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 text-sm">
                    Approved
                  </p>

                  <p className="text-xl font-bold text-green-600">
                    {approvedCount}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 text-sm">
                    Rejected
                  </p>

                  <p className="text-xl font-bold text-red-600">
                    {rejectedCount}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 text-sm">
                    Revenue
                  </p>

                  <p className="text-xl font-bold text-[#98A94A]">
                    ₱{totalRevenue.toFixed(2)}
                  </p>
                </div>

              </div>

            </div>

            {history.length === 0 ? (

              <p>No transaction history yet.</p>

            ) : (

              <div className="space-y-4">

                {history
                  .filter((item) => {

                    const nameMatch =
                      item.requester_name
                        ?.toLowerCase()
                        .includes(
                          historyFilter.toLowerCase()
                        );

                    const statusMatch =
                      historyStatus === "all" ||
                      item.status === historyStatus;

                    return nameMatch && statusMatch;

                  })
                  .map((item) => (

                    <div
                      key={item.id}
                      className="bg-[#F5F5F0] border rounded-xl p-5"
                    >

                  <div className="flex justify-between">

                    <div>

                      <p className="text-sm text-gray-500">
                        Consumer
                      </p>

                      <h3 className="font-bold text-lg text-black">
                        {item.requester_name}
                      </h3>

                      <p className="mt-2 font-semibold text-black">
                        {item.products?.name}
                      </p>

                      <p className="text-gray-600">
                        Qty: {item.quantity_requested}
                      </p>

                      <p className="text-[#98A94A] font-semibold">
                        Unit Price: ₱{item.products?.price}
                      </p>

                      <p className="font-semibold text-black">
                        Total:
                        <span className="text-[#98A94A]">
                          ₱
                          {(
                            Number(item.products?.price || 0) *
                            Number(item.quantity_requested || 0)
                          ).toFixed(2)}
                        </span>
                      </p>
                    </div>

                    <div className="text-right">

                      <span
                        className={
                          item.status === "approved"
                            ? "bg-green-100 text-green-700 px-3 py-1 rounded-full"
                            : "bg-red-100 text-red-700 px-3 py-1 rounded-full"
                        }
                      >
                        {item.status}
                      </span>

                    </div>

                  </div>

                </div>

                ))}

              </div>

            )}

          </div>

        </div>

      )}


    {showMyRequests && (

      <div className="
        fixed inset-0
        bg-black/50
        flex justify-center items-center
        z-50
      ">

        <div className="
          bg-white
          rounded-2xl
          p-6
          w-full
          max-w-2xl
          max-h-[80vh]
          overflow-y-auto
        ">

        <div className="
          flex justify-between
          items-center
          mb-6
        ">

          <h2 className="
            text-2xl
            font-bold
            text-[#98A94A]
          ">
            My Requests
          </h2>

          <div className="flex gap-2">

            <button
              onClick={exportMyRequestsPdf}
              className="
                bg-[#98A94A]
                text-white
                px-4 py-2
                rounded-lg
              "
            >
              Export PDF
            </button>

            <button
              onClick={() =>
                setShowMyRequests(false)
              }
              className="
                text-3xl
                text-gray-400
              "
            >
              ×
            </button>

          </div>

        </div>

          {myRequests.length === 0 ? (

            <p>
              No requests yet.
            </p>

          ) : (

            <div className="space-y-4">

              {myRequests.map((item) => (

                <div
                  key={item.id}
                  className="
                    border
                    rounded-xl
                    p-5
                    bg-[#F5F5F0]
                    text-black
                  "
                >

                  <div className="flex justify-between items-start">

                    <div>

                      <h3 className="
                        text-xl
                        font-bold
                      ">
                        {item.products?.name}
                      </h3>

                      <p className="mt-2">
                        Qty Requested:
                        <strong>
                          {" "}
                          {item.quantity_requested}
                        </strong>
                      </p>

                      <p>
                        Unit Price:
                        <strong className="text-[#98A94A]">
                          {" "}
                          ₱{item.products?.price}
                        </strong>
                      </p>

                      <p>
                        Notes:
                        <strong>
                          {" "}
                          {item.notes || "No notes"}
                        </strong>

                      </p>

                      {item.status === "rejected" &&
                      item.rejection_reason && (

                        <p className="mt-2">

                          Rejection Reason:

                          <strong className="text-red-600">
                            {" "}
                            {item.rejection_reason}
                          </strong>

                        </p>

                      )}

                    </div>

                    <div>

                      {item.status === "approved" && (
                        <span className="
                          bg-green-100
                          text-green-700
                          px-3 py-1
                          rounded-full
                          font-medium
                        ">
                          Approved
                        </span>
                      )}

                      {item.status === "pending" && (
                        <span className="
                          bg-yellow-100
                          text-yellow-700
                          px-3 py-1
                          rounded-full
                          font-medium
                        ">
                          Pending
                        </span>
                      )}

                      {item.status === "rejected" && (
                        <span className="
                          bg-red-100
                          text-red-700
                          px-3 py-1
                          rounded-full
                          font-medium
                        ">
                          Rejected
                        </span>
                      )}

                    </div>

                  </div>

                </div>
              ))}

            </div>

          )}

        </div>

      </div>

    )}

    {showRejectModal && (

        <div className="
          fixed inset-0
          bg-black/50
          flex justify-center items-center
          z-50
        ">

          <div className="
            bg-white
            rounded-2xl
            p-6
            w-full
            max-w-md
          ">

            <h2 className="
              text-2xl
              font-bold
              text-red-600
              mb-4
            ">
              Reject Request
            </h2>

            <textarea
              value={rejectReason}
              onChange={(e) =>
                setRejectReason(
                  e.target.value
                )
              }
              placeholder="
                Enter rejection reason...
              "
              rows={4}
              className="
                w-full
                border
                rounded-lg
                p-3
                text-black
              "
            />

            <div className="
              flex gap-3 mt-4
            ">

              <button
                onClick={() =>
                  setShowRejectModal(false)
                }
                className="
                  flex-1
                  bg-gray-200
                  rounded-lg
                  p-3
                "
              >
                Cancel
              </button>

              <button
                onClick={
                  handleRejectRequest
                }
                className="
                  flex-1
                  bg-red-600
                  text-white
                  rounded-lg
                  p-3
                "
              >
                Confirm Reject
              </button>

            </div>

          </div>

        </div>

      )}


    {previewImage && (

      <div
      className="
      fixed inset-0
      bg-black/80
      flex
      justify-center
      items-center
      z-[999]
      "
      onClick={()=>
      setPreviewImage(null)
      }
      >

      <img

      src={previewImage}

      className="
      max-w-[90vw]
      max-h-[90vh]
      rounded-xl
      "
      />

      </div>

      )}
    </main>
  );

  
}