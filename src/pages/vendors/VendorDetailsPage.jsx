import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Search, Plus, MoreHorizontal, Mail, ExternalLink, ChevronUp, ChevronDown, Edit, X, Calendar, Download, Package } from 'lucide-react';
import {
  getVendorDetails,
  getVendorCommercialTerms,
  getVendorReelSpecifications,
  getVendorOrderHistory
} from '../../services/vendorDetailsApi';
import { getVendors } from '../../services/vendorlistApi';


const CURRENCY_SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ', AUD: 'A$', CAD: 'C$' };

// Shows an amount in the vendor's own currency (INR keeps Indian grouping)
const formatMoney = (value, code = 'INR') => {
  const c = code || 'INR';
  const symbol = CURRENCY_SYMBOLS[c] !== undefined ? CURRENCY_SYMBOLS[c] : `${c} `;
  return `${symbol}${Number(value || 0).toLocaleString(c === 'INR' ? 'en-IN' : 'en-US', {
    maximumFractionDigits: 2,
  })}`;
};

const currencyLabel = (code) => {
  if (!code) return '-';
  return CURRENCY_SYMBOLS[code] ? `${code} (${CURRENCY_SYMBOLS[code].trim()})` : code;
};

const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
};

const BILL_STATUS_STYLE = {
  PAID: 'bg-[#dcfce7] text-[#16a34a]',
  OVERDUE: 'bg-[#fee2e2] text-[#ef4444]',
  PENDING: 'bg-[#fde68a] text-[#b45309]',
};

const REEL_PAGE_SIZE = 10;

const DELIVERY_STATUS_STYLE = {
  DELIVERED: 'bg-[#dcfce7] text-[#16a34a]',
  RECEIVED: 'bg-[#dcfce7] text-[#16a34a]',
  CLOSED: 'bg-[#dcfce7] text-[#16a34a]',
  PENDING: 'bg-[#fde68a] text-[#b45309]',
  PARTIAL: 'bg-[#ffedd5] text-[#d97706]',
  CANCELLED: 'bg-[#fee2e2] text-[#ef4444]',
};

const formatStatusLabel = (v) => {
  const t = String(v || 'Pending').replace(/_/g, ' ').toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const VendorDetailsPage = () => {
  const { id: vendorId } = useParams();
  const navigate = useNavigate();
  const [addressExpanded, setAddressExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState('Overview');
  const [selectedBox, setSelectedBox] = useState(null);

  // State
  const [vendorList, setVendorList] = useState([]);
  const [vendor, setVendor] = useState(null);
  const [summary, setSummary] = useState(null);
  const [addresses, setAddresses] = useState({ billing: null, shipping: null });
  const [contacts, setContacts] = useState([]);
  const [banks, setBanks] = useState([]);
  const [commercialTerms, setCommercialTerms] = useState(null);
  const [orderHistory, setOrderHistory] = useState([]);
  const [reelSpecs, setReelSpecs] = useState([]);
  const [reelSearch, setReelSearch] = useState('');
  const [reelPage, setReelPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVendorList();
  }, []);

  useEffect(() => {
    if (vendorId) {
      fetchVendorData(vendorId);
    }
  }, [vendorId]);

  const fetchVendorList = async () => {
    try {
      const res = await getVendors({ limit: 50 });
      setVendorList(res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchVendorData = async (id) => {
    setLoading(true);

    try {
      const details = await getVendorDetails(id);
      setVendor(details.data.vendor);
      setSummary(details.data.summary);
      setAddresses(details.data.addresses || { billing: null, shipping: null });
      setContacts(details.data.contacts || []);
      setBanks(details.data.banks || []);
    } catch (e) {
      console.error('Failed to fetch details:', e);
    }

    try {
      const terms = await getVendorCommercialTerms(id);
      setCommercialTerms(terms.data || {});
    } catch (e) {
      console.error('Failed to fetch terms:', e);
    }

    try {
      const orders = await getVendorOrderHistory(id);
      // Accept either a plain array or a { rows } / { data } wrapper.
      const list = Array.isArray(orders.data)
        ? orders.data
        : (orders.data?.rows || orders.data?.data || []);
      setOrderHistory(list);
    } catch (e) {
      console.error('Failed to fetch orders:', e);
    }

    try {
      const specs = await getVendorReelSpecifications(id);
      setReelSpecs(specs.data || []);
    } catch (e) {
      console.error('Failed to fetch specs:', e);
    }

    setLoading(false);
  };

  if (loading || !vendor) {
    return <div className="p-8 text-center text-gray-500">Loading vendor details...</div>;
  }


  return (
    <div className="flex h-full bg-[#f4f7f9] p-1.5 gap-1.5 overflow-hidden">

      {/* ── Left Sidebar (List) ── */}
      <div className="w-full lg:w-[260px] shrink-0 flex flex-col bg-white rounded-[20px] shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-3 pb-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-1 cursor-pointer">
              <h2 className="text-[16px] font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#ff3b30] via-[#b82db8] to-[#5a67d8]">All Vendor</h2>
              <ChevronDown className="w-5 h-5 text-[#8b5cf6]" />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => navigate('/vendors/new')}
                className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white hover:bg-gray-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-black hover:bg-gray-200 transition-colors">
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder="Search vendor, product or item..."
              className="w-full pl-8 pr-3 py-2 text-[12px] bg-gray-100 border border-transparent rounded-md focus:bg-white focus:border-blue-500 focus:outline-none"
            />
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3 hide-scrollbar">
          {vendorList.map(v => (
            <div
              key={v.vendorId || v.id}
              onClick={() => navigate(`/vendors/${v.vendorId || v.id}`)}
              className={`rounded-2xl px-3 py-2 cursor-pointer hover:shadow-md transition-all shadow-sm border mb-2.5 ${String(v.vendorId || v.id) === String(vendorId)
                  ? 'bg-gradient-to-br from-[#ffede1] via-[#fae8f8] to-[#efdfff] border-transparent'
                  : 'bg-white hover:bg-gradient-to-br hover:from-[#ffede1] hover:via-[#fae8f8] hover:to-[#efdfff] hover:border-transparent border-gray-100'
                }`}
            >
              <div className="flex justify-between items-center mb-0.5">
                <span className="text-[12px] font-medium text-[#374151]">{v.vendorCode || v.vendor_code || 'VEND-0000'}</span>
              </div>
              <h3 className="text-[11px] font-bold text-[#111827] mb-1 uppercase leading-snug truncate">
                {v.displayName || v.display_name || v.name}
              </h3>
              <div className="text-right">
                <span className="text-[14px] font-bold text-[#111827]">{formatMoney(v.payable ?? v.opening_balance ?? 0, v.currencyCode)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right Area (Details) ── */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden bg-transparent">

        {/* Top Header Card */}
        <div className="bg-white shrink-0 border border-gray-100 rounded-[20px] shadow-sm mb-1">
          <div className="px-3 lg:px-4 p-3">

            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-5">
                <div className="w-12 h-12 rounded-[14px] bg-gradient-to-br from-[#ff3b30] to-[#b82db8] flex items-center justify-center text-white text-[18px] font-bold shadow-sm shrink-0">
                  {vendor.displayName ? vendor.displayName.substring(0, 2).toUpperCase() : 'V'}
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-[18px] font-bold text-[#1a233a]">{vendor.displayName}</h1>
                    <span className="text-[12px] text-gray-400 font-medium">{vendor.vendorCode}</span>
                  </div>
                  <div className="text-[11.5px] text-gray-500 mt-1 font-medium">
                    {vendor.vendorType} · {vendor.companyName} · Owner: {vendor.primaryContactFirstName} {vendor.primaryContactLastName}
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 bg-[#e0f2fe] text-[#0284c7] text-[11px] font-bold rounded-full">{vendor.status || 'Active'}</span>
            </div>

            {/* Divider */}
            <div className="h-[1px] bg-gray-100 my-5"></div>

            {/* Stat Cards */}
            <div className="flex gap-3 overflow-x-auto pb-2 hide-scrollbar">
              <div className="bg-[#f8fafc] rounded-[10px] p-3 min-w-[120px] border border-gray-100 flex-1">
                <div className="text-[10px] text-gray-500 font-semibold mb-1 truncate">Total Purchase Value</div>
                <div className="text-[18px] font-bold text-[#1a233a]">{formatMoney(summary?.lifetimeValue, vendor.currencyCode)}</div>
                <div className="text-[9.5px] text-gray-400 mt-1 font-medium truncate">Lifetime</div>
              </div>
              <div className="bg-[#f8fafc] rounded-[10px] p-3 min-w-[120px] border border-gray-100 flex-1">
                <div className="text-[10px] text-gray-500 font-semibold mb-1 truncate">Lifetime Orders</div>
                <div className="text-[18px] font-bold text-[#1a233a]">{summary?.lifetimeOrders || '0'}</div>
                <div className="text-[9.5px] text-gray-400 mt-1 font-medium truncate">Total count</div>
              </div>
              <div className="bg-[#f8fafc] rounded-[10px] p-3 min-w-[120px] border border-gray-100 flex-1">
                <div className="text-[10px] text-gray-500 font-semibold mb-1 truncate">Outstanding Balance</div>
                <div className="text-[18px] font-bold text-[#1a233a]">{formatMoney(summary?.outstandingBalance, vendor.currencyCode)}</div>
              </div>
            </div>
          </div>
        </div>


        {/* Bottom Content Card */}
        <div className="bg-white flex-1 flex flex-col overflow-hidden border border-gray-100 rounded-[20px] shadow-sm">
          {/* Tabs */}
          <div className="flex gap-6 px-3 lg:px-4 pt-3 shrink-0 border-b border-gray-100">
            {['Overview', 'Commercial Terms', 'Reel Specification', 'Order History'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`relative pb-3 text-[13px] transition-colors ${activeTab === tab
                  ? 'font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#ff3b30] via-[#b82db8] to-[#5a67d8]'
                  : 'font-semibold text-gray-500 hover:text-gray-700'
                  }`}
              >
                {tab}
                {activeTab === tab && (
                  <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#ff3b30] via-[#b82db8] to-[#5a67d8]"></div>
                )}
              </button>
            ))}
          </div>


          {/* Scrollable Tab Content Area */}
          <div className="flex-1 overflow-y-auto p-3 lg:p-4 bg-[#f8fafc] rounded-b-[20px]">
            {/* Tab Content - Overview */}
            {activeTab === 'Overview' && (
              <div className="space-y-6">

                <div className="bg-white rounded-[12px] p-2.5 shadow-sm border border-gray-100">
                  <div className="space-y-4">

                    <div className="flex justify-end">
                      <button
                        onClick={() => navigate(`/vendors/${vendorId}/edit`)}
                        className="p-1.5 border border-gray-100 rounded-md bg-white hover:bg-gray-50 text-gray-400 transition-colors shadow-sm"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    </div>

                    {/* ── Top Row: Profile & Payment ── */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

                      {/* Vendor Profile Card */}
                      <div className="bg-white rounded-[12px] border border-gray-100 shadow-sm p-5 relative">
                        <div className="border-b border-gray-100 pb-3 mb-4">
                          <h3 className="text-[15px] font-bold tracking-wide bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] bg-clip-text text-transparent inline-block">Vendor Profile</h3>
                        </div>

                        <div className="flex items-center gap-4 mb-5">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#ff3b30] to-[#b82db8] flex items-center justify-center text-white text-[15px] font-bold shadow-sm shrink-0">
                            {vendor.displayName ? vendor.displayName.substring(0, 2).toUpperCase() : 'V'}
                          </div>
                          <div>
                            <h4 className="text-[14px] font-bold text-[#1a233a] leading-tight">{vendor.companyName}</h4>
                            <span className="text-[11px] text-gray-400 font-medium">{vendor.vendorCode}</span>
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <div className="grid grid-cols-[120px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">Vendor Type</span>
                            <span className="font-bold text-[#1a233a]">{vendor.vendorType || '-'}</span>
                          </div>
                          <div className="grid grid-cols-[120px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">Website</span>
                            <span className="font-bold text-[#1a233a]">
                              {vendor.website ? (
                                <a
                                  href={/^https?:\/\//i.test(vendor.website) ? vendor.website : `https://${vendor.website}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="hover:underline break-all"
                                >
                                  {vendor.website}
                                </a>
                              ) : '-'}
                            </span>
                          </div>
                          <div className="grid grid-cols-[120px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">PAN</span>
                            <span className="font-bold text-[#1a233a]">{vendor.pan || '-'}</span>
                          </div>
                          <div className="grid grid-cols-[120px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">GSTIN</span>
                            <span className="font-bold text-[#1a233a]">{vendor.gstin || '-'}</span>
                          </div>
                          <div className="grid grid-cols-[120px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">MSME Register</span>
                            <span className="font-bold text-[#1a233a]">{vendor.msme || '-'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Payment Details Card */}
                      <div className="bg-white rounded-[12px] border border-gray-100 shadow-sm p-5 relative flex flex-col h-full">
                        <div className="border-b border-gray-100 pb-3 mb-4">
                          <h3 className="text-[15px] font-bold tracking-wide bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] bg-clip-text text-transparent inline-block">Payment Details</h3>
                        </div>

                        {/* rows start level with "Vendor Type" and end level with "MSME Register" */}
                        <div className="flex-1 flex flex-col justify-between mt-[60px]">
                          <div className="grid grid-cols-[140px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">Vendor Region</span>
                            <span className="font-bold text-[#1a233a]">{vendor.salesRegionId || '-'}</span>
                          </div>
                          <div className="grid grid-cols-[140px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">Currency</span>
                            <span className="font-bold text-[#1a233a]">{currencyLabel(vendor.currencyCode || 'INR')}</span>
                          </div>
                          <div className="grid grid-cols-[140px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">Opening Balance</span>
                            <span className="font-bold text-[#1a233a]">{formatMoney(vendor.openingBalance, vendor.currencyCode)}</span>
                          </div>
                          <div className="grid grid-cols-[140px_1fr] items-center text-[13px]">
                            <span className="text-gray-400 font-medium">Payment Terms</span>
                            <span className="font-bold text-[#1a233a]">{vendor.paymentTerms || 'Net 30'}</span>
                          </div>
                        </div>
                      </div>

                    </div>

                    <div className="bg-white rounded-[12px] border border-blue-50 shadow-sm p-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 relative gap-0">
                        <div className="pr-6 border-r-2 border-pink-300">
                          <div className="flex justify-between items-center mb-2">
                            <h3 className="text-[14px] font-bold text-gray-500">Billing Address</h3>
                          </div>
                          <div className="text-[12px] font-bold text-[#4b5563] leading-snug">
                            {addresses?.billing?.attention && <>{addresses.billing.attention}<br /></>}
                            {addresses?.billing?.street1 && <>{addresses.billing.street1}<br /></>}
                            {addresses?.billing?.street2 && <>{addresses.billing.street2}<br /></>}
                            {addresses?.billing?.city && <>{addresses.billing.city}, {addresses.billing.state} {addresses.billing.zipCode}</>}
                            {!addresses?.billing && 'No billing address provided.'}
                          </div>
                        </div>

                        <div className="pl-6">
                          <div className="flex justify-between items-center mb-2">
                            <h3 className="text-[14px] font-bold text-gray-500">Shipping Address</h3>
                          </div>
                          <div className="text-[12px] font-bold text-[#4b5563] leading-snug">
                            {addresses?.shipping?.attention && <>{addresses.shipping.attention}<br /></>}
                            {addresses?.shipping?.street1 && <>{addresses.shipping.street1}<br /></>}
                            {addresses?.shipping?.street2 && <>{addresses.shipping.street2}<br /></>}
                            {addresses?.shipping?.city && <>{addresses.shipping.city}, {addresses.shipping.state} {addresses.shipping.zipCode}</>}
                            {!addresses?.shipping && 'No shipping address provided.'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>


                <div className="bg-white rounded-[12px] border border-blue-50 shadow-sm p-5">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-[15px] font-bold tracking-wide bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] bg-clip-text text-transparent inline-block">Contacts Directory</h3>
                  </div>
                  <div className="flex flex-col divide-y divide-gray-100">
                    {contacts.length === 0 && <div className="text-gray-500 text-[13px] py-4">No contacts found.</div>}
                    {contacts.map((contact, idx) => {
                      const contactName = contact.name || (contact.firstName ? `${contact.firstName} ${contact.lastName || ''}`.trim() : null) || 'Unknown Contact';
                      return (
                        <div key={idx} className="flex items-center justify-between py-2.5 hover:bg-gray-50/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[12px] font-bold text-gray-600">
                              {contactName !== 'Unknown Contact' ? contactName.substring(0, 2).toUpperCase() : 'C'}
                            </div>
                            <div>
                              <div className="text-[13px] font-bold text-[#1a233a]">{contactName}</div>
                              <div className="text-[11px] text-gray-400 mt-0.5">{contact.designation || contact.department || '-'}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5 text-gray-500 text-[10px] font-medium bg-gray-50 px-2.5 py-1 rounded-full border border-gray-100 shadow-sm">
                              {contact.mobileNumber || contact.phone || contact.mobile || '-'}
                            </div>
                            <div className="flex items-center gap-1.5 text-gray-500 text-[10px] font-medium bg-gray-50 px-2.5 py-1 rounded-full border border-gray-100 shadow-sm">
                              <Mail className="w-3 h-3" />
                              {contact.emailAddress || contact.email || '-'}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-[12px] border border-blue-50 shadow-sm p-5">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-[15px] font-bold tracking-wide bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] bg-clip-text text-transparent inline-block">Bank Details</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[12px] text-left">
                      <thead>
                        <tr className="text-gray-500 font-medium border-b border-gray-100">
                          <th className="pb-2 px-2">Bank Name</th>
                          <th className="pb-2 px-2">Account Holder Name</th>
                          <th className="pb-2 px-2">Account No</th>
                          <th className="pb-2 px-2">IFSC Code</th>
                        </tr>
                      </thead>
                      <tbody className="text-[#1a233a]">
                        {banks.length === 0 && (
                          <tr><td colSpan="4" className="py-4 text-center text-gray-500">No bank details found.</td></tr>
                        )}
                        {banks.map((bank, idx) => (
                          <tr key={idx} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                            <td className="py-2.5 px-2 font-medium">{bank.bankName}</td>
                            <td className="py-2.5 px-2 text-gray-600">{bank.accountHolderName || bank.accountHolder}</td>
                            <td className="py-2.5 px-2 font-medium">{bank.accountNumber}</td>
                            <td className="py-2.5 px-2 text-gray-600">{bank.ifscCode}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* Tab Content - Commercial Terms */}
            {activeTab === 'Commercial Terms' && (
              <div className="space-y-3">
                <div className="bg-white border border-blue-50 rounded-[12px] p-5 shadow-sm">
                  <h3 className="text-[15px] font-bold tracking-wide bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] bg-clip-text text-transparent inline-block">Payment Terms</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-[#f7fbff] border border-blue-100 rounded-[8px] p-4 flex flex-col justify-center">
                      <div className="text-[12px] text-gray-800 font-medium mb-1">Payment Terms</div>
                      <div className="text-[16px] font-medium text-black">{vendor?.paymentTerms || commercialTerms?.paymentTerms || 'Net 30'}</div>
                    </div>
                    <div className="bg-[#f7fbff] border border-blue-100 rounded-[8px] p-4 flex flex-col justify-center">
                      <div className="text-[12px] text-gray-800 font-medium mb-1">Currency</div>
                      <div className="text-[16px] font-medium text-black">{currencyLabel(vendor?.currencyCode || commercialTerms?.currencyCode || 'INR')}</div>
                    </div>
                    <div className="bg-[#f7fbff] border border-blue-100 rounded-[8px] p-4 flex flex-col justify-center">
                      <div className="text-[12px] text-gray-800 font-medium mb-1">Payable Outstanding</div>
                      <div className="text-[16px] font-medium text-black">{formatMoney(vendor?.openingBalance ?? commercialTerms?.outstandingBalance, vendor?.currencyCode)}</div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-blue-50 rounded-[12px] p-5 shadow-sm">
                  <h3 className="text-[15px] font-bold tracking-wide bg-gradient-to-r from-[#ff7a59] via-[#d54a88] to-[#402de8] bg-clip-text text-transparent inline-block mb-3">Recent Payment Activity</h3>
                  <div className="border border-gray-100 rounded-lg overflow-hidden">
                    <div className="grid grid-cols-4 px-4 py-2.5 text-[11px] font-medium text-gray-400 bg-gray-50/60 border-b border-gray-100">
                      <div>Bill No.</div>
                      <div>Amount</div>
                      <div>Due Date</div>
                      <div className="text-right">Status</div>
                    </div>
                    {(commercialTerms?.paymentActivity || []).length === 0 && (
                      <div className="px-4 py-6 text-center text-[12px] text-gray-400">No recent payment activity.</div>
                    )}
                    {(commercialTerms?.paymentActivity || []).map((bill, idx) => {
                      const status = String(bill.status || 'Pending');
                      return (
                        <div key={bill.billId || idx} className="grid grid-cols-4 items-center px-4 py-3 text-[12px] text-[#1a233a] border-b last:border-b-0 border-gray-50">
                          <div className="font-medium">{bill.billNumber || '-'}</div>
                          <div className="font-medium">{formatMoney(bill.amount, vendor.currencyCode)}</div>
                          <div className="font-medium">{formatDate(bill.dueDate)}</div>
                          <div className="text-right">
                            <span className={`inline-flex px-3 py-0.5 rounded-full text-[10px] font-semibold ${BILL_STATUS_STYLE[status.toUpperCase()] || 'bg-gray-100 text-gray-500'}`}>
                              {status}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Tab Content - Reel Specification */}
            {activeTab === 'Reel Specification' && (() => {
              const q = reelSearch.trim().toLowerCase();
              const filtered = reelSpecs.filter((r) => !q || [r.reelCode, r.reelSpec, r.paperType]
                .some((x) => String(x || '').toLowerCase().includes(q)));
              const totalPages = Math.max(1, Math.ceil(filtered.length / REEL_PAGE_SIZE));
              const page = Math.min(reelPage, totalPages);
              const start = (page - 1) * REEL_PAGE_SIZE;
              const pageRows = filtered.slice(start, start + REEL_PAGE_SIZE);

              return (
                <div className="bg-white rounded-[16px] border border-gray-100 shadow-sm p-5">
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-[10px] bg-gradient-to-br from-[#ff3b30] to-[#b82db8] flex items-center justify-center text-white shadow-sm">
                        <Package className="w-5 h-5" />
                      </div>
                      <h3 className="text-[16px] font-bold text-[#1a233a]">Reel Specification</h3>
                      <span className="text-[13px] font-medium text-gray-500">{filtered.length} Specifications</span>
                    </div>
                    <div className="relative w-[280px]">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={reelSearch}
                        onChange={(e) => { setReelSearch(e.target.value); setReelPage(1); }}
                        placeholder="Search reel code or type"
                        className="w-full pl-9 pr-3 py-2 text-[12px] bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[13px] whitespace-nowrap">
                        <thead>
                          <tr className="text-[#1a233a] font-medium border-b border-gray-100">
                            <th className="py-4 pl-5 pr-4">Reel Code</th>
                            <th className="py-4 px-4">Reel Specification</th>
                            <th className="py-4 px-4">Paper Type</th>
                            <th className="py-4 px-4">Paper GSM</th>
                            <th className="py-4 px-4">Reel Width</th>
                            <th className="py-4 pl-4 pr-5">Reel BF</th>
                          </tr>
                        </thead>
                        <tbody className="text-[#1a233a]">
                          {pageRows.length === 0 && (
                            <tr><td colSpan="6" className="py-8 text-center text-gray-400">No reel specifications found.</td></tr>
                          )}
                          {pageRows.map((reel, idx) => (
                            <tr key={`${reel.reelId}-${idx}`} className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
                              <td className="py-3.5 pl-5 pr-4 font-bold">{reel.reelCode || '-'}</td>
                              <td className="py-3.5 px-4">
                                <span className="inline-flex px-3 py-1 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] text-[12px] font-bold">{reel.reelSpec || '-'}</span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="inline-flex px-3 py-1 rounded-md bg-[#eff6ff] border border-[#bfdbfe] text-[#2563eb] text-[12px] font-bold">{reel.paperType || '-'}</span>
                              </td>
                              <td className="py-3.5 px-4 text-gray-700">{reel.paperGsm ?? '-'}</td>
                              <td className="py-3.5 px-4 text-gray-700">{reel.reelWidth ?? '-'}</td>
                              <td className="py-3.5 pl-4 pr-5 text-gray-700">{reel.reelBf ?? '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex items-center justify-between px-5 py-4 border-t border-gray-100 text-[12px] text-gray-500">
                      <span>
                        Showing <b className="text-[#1a233a]">{filtered.length === 0 ? 0 : start + 1}</b> to <b className="text-[#1a233a]">{start + pageRows.length}</b> of <b className="text-[#1a233a]">{filtered.length}</b> specifications
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReelPage(Math.max(1, page - 1))}
                          disabled={page <= 1}
                          className="w-9 h-9 rounded-lg border border-gray-100 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                        >
                          ‹
                        </button>
                        <span className="w-9 h-9 rounded-lg border border-[#8b5cf6] text-[#7c3aed] font-medium flex items-center justify-center">{page}</span>
                        <button
                          type="button"
                          onClick={() => setReelPage(Math.min(totalPages, page + 1))}
                          disabled={page >= totalPages}
                          className="w-9 h-9 rounded-lg border border-gray-100 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                        >
                          ›
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}


            {/* Tab Content - Order History */}
            {activeTab === 'Order History' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between p-4 lg:p-5 border-b border-gray-100">
                    <h3 className="text-[16px] font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#ff3b30] to-[#5a67d8]">Order History</h3>
                    <div className="flex items-center gap-2">
                      <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-md text-[11px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        Select Date Range
                      </button>
                      <button className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-md text-[11px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                        <Download className="w-3.5 h-3.5 text-gray-400" />
                        Export
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[12px] whitespace-nowrap">
                      <thead>
                        <tr className="border-b border-gray-200 text-gray-500 font-bold uppercase text-[10px]">
                          <th className="py-3 pl-4 lg:pl-5 pr-3">PO No.</th>
                          <th className="py-3 px-3">Date</th>
                          <th className="py-3 px-3">Material</th>
                          <th className="py-3 px-3">Quantity</th>
                          <th className="py-3 px-3">Value</th>
                          <th className="py-3 px-3">Delivery Status</th>
                          <th className="py-3 pr-4 lg:pr-5 pl-3">Expected Delivery</th>
                        </tr>
                      </thead>
                      <tbody className="text-[#1a233a]">
                        {orderHistory.length === 0 && (
                          <tr><td colSpan="7" className="py-8 text-center text-gray-400">No purchase orders found for this vendor.</td></tr>
                        )}
                        {orderHistory.map((order, idx) => {
                          const statusKey = String(order.deliveryStatus || 'PENDING').toUpperCase();
                          return (
                            <tr key={order.poItemId || `${order.purchaseOrderId}-${idx}`} className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors">
                              <td className="py-3 pl-4 lg:pl-5 pr-3 font-medium">{order.poNumber || order.orderNumber || '-'}</td>
                              <td className="py-3 px-3 font-medium text-gray-600">{formatDate(order.poDate)}</td>
                              <td className="py-3 px-3 font-medium text-gray-700">{order.reelSpec || order.materialDescription || '-'}</td>
                              <td className="py-3 px-3 font-bold">{Number(order.quantity || 0).toLocaleString('en-IN')}</td>
                              <td className="py-3 px-3 font-medium">{formatMoney(order.totalAmount ?? order.value, vendor.currencyCode)}</td>
                              <td className="py-3 px-3">
                                <span className={`inline-flex px-3 py-1 text-[10px] font-bold rounded-full ${DELIVERY_STATUS_STYLE[statusKey] || 'bg-gray-100 text-gray-500'}`}>
                                  {formatStatusLabel(order.deliveryStatus)}
                                </span>
                              </td>
                              <td className="py-3 pr-4 lg:pr-5 pl-3 font-medium text-gray-600">{formatDate(order.expectedDeliveryDate)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* Box Specification Modal */}
      {selectedBox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px] p-4">
          <div className="bg-white rounded-[20px] shadow-2xl w-full max-w-[550px] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex justify-between items-start p-6 pb-4">
              <div>
                <h2 className="text-[18px] font-bold text-[#1a233a] mb-1">{selectedBox.name}</h2>
                <div className="text-[11px] text-gray-400">{selectedBox.code}</div>
              </div>
              <button onClick={() => setSelectedBox(null)} className="text-gray-400 hover:text-gray-800 transition-colors p-1 rounded-full hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 pt-5 flex gap-8">
              {/* Left Column */}
              <div className="flex-1 space-y-6 border-r border-gray-100 pr-8">
                <div>
                  <div className="text-[10px] text-gray-400 font-medium mb-1 uppercase tracking-wider">Box Size (L×W×H)</div>
                  <div className="text-[13px] text-[#1a233a] font-medium">{selectedBox.size}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-medium mb-1 uppercase tracking-wider">Ply</div>
                  <div className="text-[13px] text-[#1a233a] font-medium">{selectedBox.ply}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-medium mb-1 uppercase tracking-wider">Die Number</div>
                  <div className="text-[13px] text-[#1a233a] font-medium">{selectedBox.dieNumber}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-medium mb-1 uppercase tracking-wider">ECT Requirement</div>
                  <div className="text-[13px] text-[#1a233a] font-medium">{selectedBox.ect}</div>
                </div>
              </div>

              {/* Right Column */}
              <div className="flex-1 space-y-6 pl-2">
                <div>
                  <div className="text-[10px] text-gray-400 font-medium mb-1 uppercase tracking-wider">Flute Type</div>
                  <div className="text-[13px] text-[#1a233a] font-medium">{selectedBox.flute}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-medium mb-1 uppercase tracking-wider">GSM Combo</div>
                  <div className="text-[13px] text-[#1a233a] font-medium">{selectedBox.gsm}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-medium mb-1 uppercase tracking-wider">Print Colors</div>
                  <div className="text-[13px] text-[#1a233a] font-medium">{selectedBox.print}</div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-400 font-medium mb-1 uppercase tracking-wider">Status</div>
                  <div className="text-[12.5px] leading-snug">
                    <span className={selectedBox.status === 'Under Review' ? "text-[#ea580c] font-medium" : "text-[#16a34a] font-medium"}>{selectedBox.status}</span> <span className="text-gray-500">{selectedBox.statusMessage}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDetailsPage;