import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown, Plus, Minus, GripVertical, Bookmark, Check, HandCoins, UploadCloud, User, Trash2
} from 'lucide-react';
import { getVendors } from '../../services/vendorlistApi';
import { createBill } from '../../services/createBillApi';
import { getVendorOrderHistory } from '../../services/vendorDetailsApi';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

// Today's date (local) as YYYY-MM-DD.
const getTodayStr = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Number inputs: do not allow '-', '+' or 'e'.
const blockInvalidNumberKeys = (e) => {
  if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault();
};

const blankRow = () => ({
  id: Date.now() + Math.random(),
  itemDetails: "",
  reelDescription: "",
  quantity: "",
  rate: "",
  customerDetails: ""
});

const CreateBillPage = () => {
  const navigate = useNavigate();

  // Store all vendors fetched from backend
  const [vendors, setVendors] = useState([]);

  // Currently selected vendor
  const [selectedVendorId, setSelectedVendorId] = useState("");

  // Get the complete vendor object for the selected vendor
  const selectedVendor = vendors.find(
    (vendor) =>
      String(vendor.vendorId) === String(selectedVendorId)
  );

  // Loading state for vendor dropdown
  const [vendorsLoading, setVendorsLoading] = useState(false);

  // Error message
  const [vendorError, setVendorError] = useState("");

  const [billNumber, setBillNumber] = useState("");
  // orderNumber holds the purchase_order_id (a number) chosen from the vendor's purchase orders.
  const [orderNumber, setOrderNumber] = useState("");
  const [vendorOrders, setVendorOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [billDate, setBillDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [accountsPayable, setAccountsPayable] = useState("");
  const [subject, setSubject] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const todayStr = getTodayStr();

  // Item rows come from the selected purchase order.
  const [rows, setRows] = useState([blankRow()]);

  // Discount value entered by the user
  const [discount, setDiscount] = useState("");

  // Discount type: percentage or fixed ₹ amount
  const [discountType, setDiscountType] = useState("amount");

  // Selected GST rate
  const [taxRate, setTaxRate] = useState(0);


  const removeRow = (id) =>
    setRows(prev => {
      const next = prev.filter(r => r.id !== id);
      return next.length ? next : [blankRow()];
    });

  const tabs = ['Expenses', 'Procurement', 'Purchase Order', 'Bills', 'Payment'];
  const activeTab = 'Bills';

  /*
 * Fetch vendors from backend when Create Bill page loads.
 */
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        setVendorsLoading(true);
        setVendorError("");

        const result = await getVendors({ limit: 100 });
        setVendors(result.data || []);

      } catch (error) {
        console.error("Vendor fetch error:", error);
        setVendorError(
          error.message || "Unable to load vendors"
        );
      } finally {
        setVendorsLoading(false);
      }
    };

    fetchVendors();
  }, []);

  // Next bill number (e.g. BILL-000014). The backend generates it; if that
  // endpoint is not available yet, fall back to counting the existing bills.
  useEffect(() => {
    const loadNextBillNumber = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/purchase/bills/next-number`);
        const json = await res.json();
        if (res.ok && json.data?.billNumber) {
          setBillNumber(json.data.billNumber);
          return;
        }
        throw new Error('next-number endpoint unavailable');
      } catch (primaryError) {
        try {
          const res = await fetch(`${API_BASE_URL}/purchase/bills?limit=1000`);
          const json = await res.json();
          const list = Array.isArray(json.data)
            ? json.data
            : (json.data?.rows || json.data?.data || []);

          let max = 0;
          list.forEach((b) => {
            const n = parseInt(String(b.billNumber ?? b.bill_number ?? '').replace(/\D/g, ''), 10);
            if (!Number.isNaN(n) && n > max) max = n;
          });
          const total = Number(json.pagination?.totalRecords ?? json.pagination?.total ?? 0);
          const next = Math.max(max, total, list.length) + 1;
          setBillNumber(`BILL-${String(next).padStart(6, '0')}`);
        } catch (error) {
          console.error('Failed to generate bill number:', error);
          setBillNumber('');
        }
      }
    };

    loadNextBillNumber();
  }, []);

  // When a purchase order is chosen, fill the item rows from that order.
  useEffect(() => {
    if (!orderNumber) {
      setRows([blankRow()]);
      return;
    }

    const loadOrderItems = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/purchase-orders/${orderNumber}`);
        const json = await res.json();
        const items = json.data?.items || [];

        setRows(
          items.length
            ? items.map((it) => ({
                id: it.po_item_id ?? Date.now() + Math.random(),
                itemDetails: it.reel_spec || "",
                reelDescription: it.reel_description || "",
                quantity: it.quantity != null ? String(Number(it.quantity)) : "",
                rate: it.unit_rate != null ? String(Number(it.unit_rate)) : "",
                customerDetails: ""
              }))
            : [blankRow()]
        );
      } catch (error) {
        console.error('Failed to load purchase order items:', error);
        setRows([blankRow()]);
      }
    };

    loadOrderItems();
  }, [orderNumber]);

  // Load the selected vendor's purchase orders for the Order Number dropdown.
  useEffect(() => {
    setOrderNumber("");
    setVendorOrders([]);
    if (!selectedVendorId) return;

    const fetchOrders = async () => {
      try {
        setOrdersLoading(true);
        const result = await getVendorOrderHistory(selectedVendorId);
        const list = Array.isArray(result.data)
          ? result.data
          : (result.data?.rows || result.data?.data || []);

        // The history returns one row per PO item; keep one entry per purchase order.
        const seen = new Map();
        list.forEach((o) => {
          const id = o.purchaseOrderId;
          if (id != null && !seen.has(id)) {
            seen.set(id, { id, number: o.poNumber || o.orderNumber || `PO-${id}` });
          }
        });
        setVendorOrders([...seen.values()]);
      } catch (error) {
        console.error("Failed to load purchase orders:", error);
        setVendorOrders([]);
      } finally {
        setOrdersLoading(false);
      }
    };

    fetchOrders();
  }, [selectedVendorId]);

  // Total quantity from all item rows
  const totalQuantity = rows.reduce(
    (total, row) => total + Number(row.quantity || 0),
    0
  );

  // Subtotal = Quantity × Rate for every row
  const subtotal = rows.reduce(
    (total, row) =>
      total +
      Number(row.quantity || 0) * Number(row.rate || 0),
    0
  );

  // Discount calculation
  const discountValue =
    discountType === "percent"
      ? (subtotal * Number(discount || 0)) / 100
      : Number(discount || 0);

  // Amount after discount
  const taxableAmount = Math.max(
    0,
    subtotal - discountValue
  );

  // GST calculation
  const taxAmount =
    (taxableAmount * Number(taxRate || 0)) / 100;

  // Final grand total
  const grandTotal =
    taxableAmount + taxAmount;

  const handleSave = async () => {
    if (!selectedVendorId || !orderNumber) {
      alert("Please select a Vendor and an Order Number.");
      return;
    }
    if (!billNumber) {
      alert("Bill number could not be generated. Please reload the page.");
      return;
    }
    if (!billDate || !dueDate) {
      alert("Please select the Bill Date and Due Date.");
      return;
    }
    if (billDate < todayStr) {
      alert("Bill date cannot be in the past.");
      return;
    }
    if (dueDate < billDate) {
      alert("Due date cannot be before the bill date.");
      return;
    }
    if (rows.some(r => !r.itemDetails || !(Number(r.quantity) > 0) || !(Number(r.rate) > 0))) {
      alert("Every item needs a quantity and a rate greater than 0.");
      return;
    }
    try {
      setIsSaving(true);
      const payload = {
        vendor_id: selectedVendorId,
        vendor_code: selectedVendor?.vendorCode || null,
        bill_number: billNumber,
        purchase_order_id: Number(orderNumber),
        billing_address: selectedVendor?.primaryAddress || "", // placeholder if needed
        shipping_address: "",
        bill_date: billDate,
        due_date: dueDate,
        delivery_status: 'Pending',
        grn_status: 'Pending',
        item_count: rows.length,
        item_total: subtotal,
        gst_rate: taxRate,
        gst_amount: taxAmount,
        discount_rate: discountType === "percent" ? Number(discount || 0) : 0,
        discount_amount: discountValue,
        total_amount: grandTotal,
        remarks: remarks,
        items: rows.map(r => ({
          reel_spec: r.itemDetails,
          reel_description: r.reelDescription || "",
          quantity: Number(r.quantity),
          unit_rate: Number(r.rate),
          total_amount: Number(r.quantity) * Number(r.rate),
          remarks: r.customerDetails || ""
        }))
      };

      const data = await createBill(payload);
      if (data.success) {
        navigate('/purchase', { state: { activeTab: 'Bills' } });
      } else {
        alert(data.message || "Failed to save bill");
      }
    } catch (err) {
      console.error(err);
      alert("Error: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="flex-1 flex flex-col overflow-hidden bg-[#f4f7f9] p-1.5 gap-1.5">
      {/* ── Sub Navigation ── */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm shrink-0 px-8">
        <nav className="flex space-x-1">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => navigate('/purchase', { state: { activeTab: tab } })}
              className={`flex items-center gap-1 px-4 py-2 text-[13px] border-b-2 transition-colors whitespace-nowrap
                ${activeTab === tab
                  ? 'text-[#1a233a] font-bold border-[#1a233a]'
                  : 'text-gray-500 font-medium border-transparent hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-hidden flex flex-col gap-1.5">

        {/* Top Banner with Stepper */}
        <div className="bg-white px-6 py-2 md:px-8 md:py-3 flex items-center justify-between border border-gray-200 rounded-2xl shadow-sm shrink-0">
          <h2 className="text-[17px] md:text-[18px] font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8]">
            Create Bill
          </h2>

          <div className="flex items-center gap-0">
            {/* Step 1: Procurement */}
            <div className="flex flex-col items-center flex-shrink-0 w-16 md:w-20">
              <div className="w-8 h-8 rounded-full bg-green-400 ring-2 ring-green-100 text-white flex items-center justify-center font-semibold mb-1 z-10 relative shadow-sm">
                <Check className="w-4 h-4" strokeWidth={3} />
              </div>
              <span className="text-[10px] md:text-[11px] font-bold text-green-600">Procurement</span>
            </div>

            {/* Line */}
            <div className="w-6 md:w-10 h-[2px] bg-green-400 -ml-4 -mr-4 mb-4 z-0" />

            {/* Step 2: Purchase order */}
            <div className="flex flex-col items-center flex-shrink-0 w-16 md:w-20">
              <div className="w-8 h-8 rounded-full bg-green-400 ring-2 ring-green-100 text-white flex items-center justify-center font-semibold mb-1 z-10 relative shadow-sm">
                <Check className="w-4 h-4" strokeWidth={3} />
              </div>
              <span className="text-[10px] md:text-[11px] font-bold text-green-600">Purchase order</span>
            </div>

            {/* Line */}
            <div className="w-6 md:w-10 h-[2px] bg-green-400 -ml-4 -mr-4 mb-4 z-0" />

            {/* Step 3: Bill (Active) */}
            <div className="flex flex-col items-center flex-shrink-0 w-16 md:w-20">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#ff7a59] via-[#d54a88] to-[#402de8] ring-2 ring-pink-50 text-white flex items-center justify-center font-semibold mb-1 z-10 relative shadow-sm">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <span className="text-[10px] md:text-[11px] font-semibold text-[#1a233a] text-center leading-tight">Bill</span>
            </div>

            {/* Line */}
            <div className="w-6 md:w-10 h-[2px] bg-gray-200 -ml-4 -mr-4 mb-4 z-0" />

            {/* Step 4: Payment */}
            <div className="flex flex-col items-center flex-shrink-0 w-16 md:w-20">
              <div className="w-8 h-8 rounded-full bg-white border-2 border-gray-200 text-gray-400 flex items-center justify-center font-semibold mb-1 z-10 relative shadow-sm">
                <HandCoins className="w-4 h-4" strokeWidth={2} />
              </div>
              <span className="text-[10px] md:text-[11px] font-medium text-gray-500">Payment</span>
            </div>
          </div>
        </div>

        {/* ── Scrollable Form Area ── */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-3 custom-scrollbar">

          {/* ── Section 1: Bill Header ── */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-6 py-5 shrink-0">
            <h3 className="text-[16px] font-bold text-[#1a233a] mb-5">Vendor Name</h3>

            <div className="grid grid-cols-2 gap-x-8 gap-y-5">

              {/* Vendor Name */}
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="text-[12px] font-semibold text-gray-600">Vendor Name <span className="text-red-500">*</span></label>
                <div className="relative">
                  {/* Vendor Dropdown */}
                  <div className="relative">

                    <select
                      value={selectedVendorId}
                      onChange={(e) => {
                        setSelectedVendorId(e.target.value);
                      }}
                      disabled={vendorsLoading}
                      className="
                                  w-full
                                  border border-gray-200
                                  rounded-md
                                  bg-white
                                  text-[#1a233a]
                                  pl-3
                                  pr-10
                                  py-2.5
                                  text-[13px]
                                  shadow-sm
                                  focus:outline-none
                                  focus:border-blue-500
                                  appearance-none
                                  cursor-pointer
                                "
                    >

                      {/* Default option */}
                      <option
                        value=""
                        className="text-[#1a233a] bg-white"
                      >
                        {vendorsLoading
                          ? "Loading vendors..."
                          : "Select Vendor"}
                      </option>

                      {/* Vendors fetched from backend */}
                      {vendors.map((vendor) => (
                        <option
                          key={vendor.vendorId}
                          value={vendor.vendorId}
                          className="text-[#1a233a] bg-white"
                        >
                          {vendor.displayName ||
                            vendor.companyName ||
                            vendor.vendorCode}
                        </option>
                      ))}

                    </select>

                    {/* Dropdown Arrow */}
                    <ChevronDown
                      className="
                                absolute
                                right-3
                                top-3
                                w-4
                                h-4
                                text-[#1a233a]
                                pointer-events-none
                              "
                    />

                  </div>
                </div>

                {/* Billing Address Card */}
                {selectedVendor && (
                  <div className="mt-3 w-[300px] border border-blue-200 rounded-lg p-4 bg-[#f8faff] shadow-sm">

                    <div className="flex items-start gap-2">

                      <User className="w-4 h-4 text-gray-500 mt-0.5" />

                      <div>

                        {/* Vendor contact/name */}
                        <h4 className="text-[14px] font-bold text-[#1a233a]">
                          {selectedVendor.primaryContact ||
                            selectedVendor.displayName ||
                            selectedVendor.companyName ||
                            "Vendor"}
                        </h4>

                        {/* Company */}
                        {selectedVendor.companyName && (
                          <p className="text-[13px] text-[#1a233a] mt-1">
                            {selectedVendor.companyName}
                          </p>
                        )}

                        {/* Vendor code */}
                        {selectedVendor.vendorCode && (
                          <p className="text-[13px] text-[#1a233a]">
                            Code: {selectedVendor.vendorCode}
                          </p>
                        )}

                        {/* GST */}
                        {selectedVendor.gstin && (
                          <p className="text-[13px] text-[#1a233a]">
                            GSTIN: {selectedVendor.gstin}
                          </p>
                        )}

                        {/* Phone */}
                        {selectedVendor.primaryNumber && (
                          <p className="text-[13px] text-[#1a233a]">
                            Phone: {selectedVendor.primaryNumber}
                          </p>
                        )}

                      </div>

                    </div>

                  </div>
                )}
              </div>

              {/* Bill# */}
              <div className="flex items-center gap-4">
                <label className="w-32 text-[12px] font-bold text-gray-700 shrink-0">Bill <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  value={billNumber} 
                  readOnly
                  placeholder="Generating..." 
                  className="flex-1 border border-gray-200 rounded-md shadow-sm px-3 py-2 text-[12px] bg-gray-50 font-semibold text-[#1a233a] cursor-not-allowed focus:outline-none" 
                />
              </div>

              {/* Order Number */}
              <div className="flex items-center gap-4">
                <label className="w-32 text-[12px] font-bold text-gray-700 shrink-0">Order Number <span className="text-red-500">*</span></label>
                <select
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  disabled={!selectedVendorId || ordersLoading}
                  className="flex-1 border border-gray-200 rounded-md shadow-sm px-3 py-2 text-[12px] bg-white focus:outline-none focus:border-blue-500 disabled:bg-gray-50"
                >
                  <option value="">
                    {!selectedVendorId
                      ? "Select a vendor first"
                      : ordersLoading
                        ? "Loading orders..."
                        : vendorOrders.length === 0
                          ? "No purchase orders for this vendor"
                          : "Select Order Number"}
                  </option>
                  {vendorOrders.map((o) => (
                    <option key={o.id} value={o.id}>{o.number}</option>
                  ))}
                </select>
              </div>

              {/* Bill Date */}
              <div className="flex items-center gap-4">
                <label className="w-32 text-[12px] font-bold text-gray-700 shrink-0">Bill Date <span className="text-red-500">*</span></label>
                <input 
                  type="date" 
                  min={todayStr}
                  value={billDate} 
                  onChange={(e) => {
                    setBillDate(e.target.value);
                    if (dueDate && dueDate < e.target.value) setDueDate("");
                  }} 
                  className="flex-1 border border-gray-200 rounded-md shadow-sm px-3 py-2 text-[12px] focus:outline-none focus:border-blue-500" 
                />
              </div>

              {/* Due Date */}
              <div className="flex items-center gap-4">
                <label className="w-32 text-[12px] font-bold text-gray-700 shrink-0">Due Date <span className="text-red-500">*</span></label>
                <input 
                  type="date" 
                  min={billDate || todayStr}
                  value={dueDate} 
                  onChange={(e) => setDueDate(e.target.value)} 
                  className="flex-1 border border-gray-200 rounded-md shadow-sm px-3 py-2 text-[12px] focus:outline-none focus:border-blue-500" 
                />
              </div>

              {/* Accounts Payable */}
              <div className="flex items-center gap-4">
                <label className="w-32 text-[12px] font-bold text-gray-700 shrink-0">Accounts Payable</label>
                <input 
                  type="text" 
                  value={accountsPayable} 
                  onChange={(e) => setAccountsPayable(e.target.value)} 
                  className="flex-1 border border-gray-200 rounded-md shadow-sm px-3 py-2 text-[12px] focus:outline-none focus:border-blue-500" 
                />
              </div>

              {/* Subject */}
              <div className="flex items-center gap-4">
                <label className="w-32 text-[12px] font-bold text-gray-700 shrink-0">Subject</label>
                <input 
                  type="text" 
                  value={subject} 
                  onChange={(e) => setSubject(e.target.value)} 
                  placeholder="Enter 250 Character Subject" 
                  className="flex-1 border border-gray-200 rounded-md shadow-sm px-3 py-2 text-[12px] focus:outline-none focus:border-blue-500" 
                />
              </div>

            </div>
          </div>

          {/* ── Item Table ── */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-6 py-5 shrink-0">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[16px] font-bold text-[#1a233a]">Item Table</h2>
              <div className="relative">
                <button className="flex items-center gap-2 border border-gray-200 rounded-md px-4 py-1.5 text-[12px] font-semibold text-gray-600 bg-white hover:bg-gray-50 transition-colors shadow-sm">
                  Bulk Action <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                </button>
              </div>
            </div>

            {/* Table header */}
            <div className="grid gap-2 border-b border-gray-200 pb-2 mb-2"
              style={{ gridTemplateColumns: '32px 1fr 140px 140px 180px 140px 32px' }}>
              <div />
              <div className="text-[12px] font-semibold text-gray-500">Item Details</div>
              <div className="text-[12px] font-semibold text-gray-500">Quantity</div>
              <div className="text-[12px] font-semibold text-gray-500">Rate</div>
              <div className="text-[12px] font-semibold text-gray-500">Note</div>
              <div className="text-[12px] font-semibold text-gray-500">Amount</div>
              <div />
            </div>

            {/* Table rows */}
            {rows.map(row => (
              <div key={row.id} className="grid gap-2 items-center py-2"
                style={{ gridTemplateColumns: '32px 1fr 140px 140px 180px 140px 32px' }}>
                <GripVertical className="w-4 h-4 text-gray-300 cursor-grab mx-auto" />

                {/* Item Details */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded bg-gradient-to-tr from-[#d54a88] to-[#ff7a59] flex items-center justify-center text-white shrink-0 shadow-sm">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
                    </svg>
                  </div>
                  <input 
                    type="text" 
                    value={row.itemDetails}
                    readOnly
                    placeholder="Select an order number first"
                    className="flex-1 border border-gray-200 rounded-md shadow-sm px-3 py-2 text-[12px] bg-gray-50 font-semibold text-[#1a233a] cursor-not-allowed focus:outline-none" 
                  />
                </div>

                {/* Quantity */}
                <div className="flex items-center border border-gray-200 rounded-md shadow-sm overflow-hidden bg-white">

                  {/* Minus */}
                  <button
                    type="button"
                    onClick={() => {
                      setRows((prevRows) =>
                        prevRows.map((item) =>
                          item.id === row.id
                            ? { ...item, quantity: String(Math.max(0, (Number(item.quantity) || 0) - 1)) }
                            : item
                        )
                      );
                    }}
                    className="px-2 py-2 hover:bg-gray-50 text-gray-400"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  {/* Quantity input */}
                  <input
                    type="number"
                    min="0"
                    onKeyDown={blockInvalidNumberKeys}
                    value={row.quantity}
                    onChange={(e) => {
                      const quantity = e.target.value;
                      setRows((prevRows) =>
                        prevRows.map((item) =>
                          item.id === row.id ? { ...item, quantity } : item
                        )
                      );
                    }}
                    className="flex-1 text-center text-[12px] py-2 focus:outline-none w-10 border-none"
                  />

                  {/* Plus */}
                  <button
                    type="button"
                    onClick={() => {
                      setRows((prevRows) =>
                        prevRows.map((item) =>
                          item.id === row.id
                            ? { ...item, quantity: String((Number(item.quantity) || 0) + 1) }
                            : item
                        )
                      );
                    }}
                    className="px-2 py-2 hover:bg-gray-50 text-gray-400"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>

                </div>

                {/* Rate */}
                <div className="relative">
                  <span className="absolute left-3 top-2 text-gray-400 text-[12px]">
                    ₹
                  </span>

                  <input
                    type="number"
                    min="0"
                    onKeyDown={blockInvalidNumberKeys}
                    value={row.rate}
                    onChange={(e) => {
                      const rate = e.target.value;

                      setRows((prevRows) =>
                        prevRows.map((item) =>
                          item.id === row.id
                            ? {
                              ...item,
                              rate: rate,
                            }
                            : item
                        )
                      );
                    }}
                    className="w-full border border-gray-200 rounded-md shadow-sm pl-7 pr-3 py-2 text-[12px] focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Customer Details */}
                <div className="relative flex items-center">
                  <input 
                    type="text" 
                    value={row.customerDetails}
                    onChange={(e) => {
                      setRows(prevRows => prevRows.map(item => 
                        item.id === row.id ? { ...item, customerDetails: e.target.value } : item
                      ));
                    }}
                    className="w-full border border-gray-200 rounded-md shadow-sm px-3 py-2 text-[12px] focus:outline-none focus:border-blue-500" 
                  />
                </div>


                {/* Amount */}
                <div className="relative">
                  <span className="absolute left-3 top-2 text-gray-400 text-[12px]">
                    ₹
                  </span>

                  <input
                    type="number"
                    value={
                      Number(row.quantity || 0) *
                      Number(row.rate || 0)
                    }
                    className="w-full border border-gray-200 rounded-md shadow-sm pl-7 pr-3 py-2 text-[12px] focus:outline-none bg-gray-50"
                    readOnly
                  />
                </div>

                {/* Remove row */}
                <button onClick={() => removeRow(row.id)} className="w-7 h-7 rounded bg-red-50 text-red-400 shadow-sm hover:text-red-500 hover:bg-red-100 transition-colors flex items-center justify-center mx-auto">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {/* Add Row + note */}
            <div className="flex justify-between items-center mt-6 border-t border-gray-100 pt-4">
<span />
              <p className="text-[10px] text-gray-400">Items are taken from the selected purchase order. Quantity and rate can be adjusted.</p>
            </div>
          </div>

          {/* ── Bottom Section ──Both columns now have equal width */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 shrink-0 pb-4">

            {/* Left Column: Upload & Remarks */}
            <div className="flex flex-col gap-4">

              {/* Upload Box */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex items-center gap-4 cursor-pointer hover:shadow-md transition-shadow">
                <div className="w-12 h-12 rounded-full bg-pink-50 flex items-center justify-center shrink-0">
                  <UploadCloud className="w-5 h-5 text-pink-500" />
                </div>
                <div>
                  <h4 className="text-[14px] font-bold text-[#1a233a]">click here to Upload</h4>
                  <p className="text-[11px] text-gray-400 mt-0.5">Supporting Format IMG, PDF, JPG, PNG Format (Max 10 Mb)</p>
                </div>
              </div>

              {/* Remarks */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex-1 flex flex-col">
                <h3 className="text-[15px] font-bold text-[#1a233a] mb-4">Remarks & Note</h3>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full flex-1 border border-gray-200 rounded-md shadow-sm p-3 text-[13px] resize-none focus:outline-none focus:border-blue-500 min-h-[120px]"
                  placeholder="Enter remarks..."
                />
                <p className="text-[11px] text-gray-400 mt-3">It Will Not Be Shown In PDF</p>
              </div>

            </div>

            {/* Right Column: Invoice Totals */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col">

              <h3 className="text-[16px] font-bold text-[#1a233a] mb-6">
                Invoice Totals
              </h3>

              {/* Total Quantity */}
              <div className="flex justify-between items-center text-[13px] font-bold text-[#1a233a] mb-6">
                <span>
                  Total Quantity : {totalQuantity}
                </span>
              </div>

              {/* TDS / TCS */}
              <div className="flex items-center gap-4 mb-6 text-[12px] font-bold text-gray-500">

                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="tax_type"
                    className="w-3.5 h-3.5"
                  />
                  TDS
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer text-[#d54a88]">
                  <input
                    type="radio"
                    name="tax_type"
                    className="w-3.5 h-3.5 accent-[#d54a88]"
                    defaultChecked
                  />
                  TCS
                </label>

              </div>

              <div className="flex flex-col gap-5 flex-1">

                {/* ================= DISCOUNT ================= */}
                <div>

                  <div className="flex justify-between items-center mb-2">

                    <label className="text-[12px] font-bold text-[#1a233a]">
                      Discount
                    </label>

                    {/* Discount type buttons */}
                    <div className="flex border border-gray-200 rounded shadow-sm overflow-hidden">

                      {/* Percentage */}
                      <button
                        type="button"
                        onClick={() => setDiscountType("percent")}
                        className={`px-2 py-0.5 text-[11px] font-bold ${discountType === "percent"
                          ? "text-white bg-gradient-to-r from-[#d54a88] to-[#ff7a59]"
                          : "text-gray-500 bg-white"
                          }`}
                      >
                        %
                      </button>

                      {/* Rupee */}
                      <button
                        type="button"
                        onClick={() => setDiscountType("amount")}
                        className={`px-2 py-0.5 text-[11px] font-bold ${discountType === "amount"
                          ? "text-white bg-gradient-to-r from-[#d54a88] to-[#ff7a59]"
                          : "text-gray-500 bg-white"
                          }`}
                      >
                        ₹
                      </button>

                    </div>

                  </div>

                  <div className="flex items-center justify-between">

                    {/* Discount input */}
                    <input
                      type="number"
                      min="0"
                      onKeyDown={blockInvalidNumberKeys}
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                      className="w-[70%] border border-gray-200 shadow-sm rounded-md px-3 py-2 text-[12px] focus:outline-none focus:border-blue-500"
                      placeholder="0"
                    />

                    {/* Calculated discount amount */}
                    <span className="text-[13px] font-bold text-[#1a233a]">
                      ₹{discountValue.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>

                  </div>

                </div>


                {/* ================= TAX ================= */}
                <div>

                  <label className="block text-[12px] font-bold text-[#1a233a] mb-2">
                    Tax
                  </label>

                  <div className="flex items-center justify-between">

                    {/* Tax Dropdown */}
                    <div className="relative w-[70%]">

                      <select
                        value={taxRate}
                        onChange={(e) => {
                          setTaxRate(Number(e.target.value));
                        }}
                        className="w-full border border-gray-200 rounded-md shadow-sm pl-3 pr-8 py-2 text-[12px] focus:outline-none focus:border-blue-500 appearance-none bg-white text-gray-700"
                      >

                        <option value={0}>
                          Select Tax
                        </option>

                        <option value={5}>
                          GST 5%
                        </option>

                        <option value={12}>
                          GST 12%
                        </option>

                        <option value={18}>
                          GST 18%
                        </option>

                        <option value={28}>
                          GST 28%
                        </option>

                      </select>

                      <ChevronDown
                        className="absolute right-2 top-2.5 w-3.5 h-3.5 text-gray-400 pointer-events-none"
                      />

                    </div>

                    {/* Calculated GST */}
                    <span className="text-[13px] font-bold text-[#1a233a]">
                      - ₹{taxAmount.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>

                  </div>

                </div>

              </div>


              {/* ================= GRAND TOTAL ================= */}
              <div className="mt-6 bg-[#f8f5ff] rounded-xl px-5 py-4 shadow-sm border border-[#eee8fc] flex justify-between items-center">

                <div>

                  <div className="text-[15px] font-bold text-[#1a233a]">
                    Grand Total
                  </div>

                  <div className="text-[10px] text-gray-500 mt-1">
                    (Charges - Allowances + Adjustment)
                  </div>

                </div>

                <div className="text-[20px] font-bold text-[#5a32ea]">
                  ₹{grandTotal.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>

              </div>

            </div>

          </div>
        </div>
      </div>

      <div className="flex-shrink-0 bg-white border-t border-gray-200 px-8 py-3 flex justify-end items-center gap-3">
        <button
          onClick={() => navigate('/purchase', { state: { activeTab: 'Bills' } })}
          className="px-4 py-1.5 rounded-lg border border-gray-300 text-[13px] font-semibold text-gray-600 hover:bg-gray-50 transition-colors bg-white shadow-sm"
        >
          Cancel
        </button>
        <button className="px-4 py-1.5 rounded-lg bg-gray-100 text-[13px] font-semibold text-gray-700 hover:bg-gray-200 transition-colors flex items-center shadow-sm">
          <Bookmark className="w-3.5 h-3.5 mr-1.5 text-gray-500" />
          Save Draft
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-6 py-1.5 rounded-lg bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] text-white text-[13px] font-bold shadow-sm hover:opacity-90 transition-colors disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save"}
        </button>
      </div>

    </main>
  );
};

export default CreateBillPage;