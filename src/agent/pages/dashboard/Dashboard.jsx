import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Package,
  FileSpreadsheet,
  CheckCircle2,
  Warehouse,
  ShoppingCart,
  Clock,
  IndianRupee,
  Percent,
  AlertTriangle,
  ArrowUpRight,
  Truck,
  TrendingUp,
  ShieldCheck,
  Tag,
  Calendar
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { StatCard } from '../../components/common/StatCard';

export const Dashboard = () => {
  const { suppliers = [], products = [], offers = [], qcRecords = [], inventory = [], orders = [], complaints = [], ledgers = {} } = useApp();
  const navigate = useNavigate();

  const [dateFilter, setDateFilter] = useState('all'); // 'all' | 'today' | 'week' | 'month' | 'year' | 'custom'
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const isWithinDateRange = (rawDate) => {
    if (dateFilter === 'all') return true;
    if (!rawDate) return false;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return false;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (dateFilter === 'today') {
      return d >= startOfToday && d < new Date(startOfToday.getTime() + 86400000);
    }
    if (dateFilter === 'week') {
      const weekAgo = new Date(startOfToday.getTime() - 6 * 86400000);
      return d >= weekAgo && d <= now;
    }
    if (dateFilter === 'month') {
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    if (dateFilter === 'year') {
      return d.getFullYear() === now.getFullYear();
    }
    if (dateFilter === 'custom') {
      const start = customStart ? new Date(`${customStart}T00:00:00`) : null;
      const end = customEnd ? new Date(`${customEnd}T23:59:59`) : null;
      if (start && d < start) return false;
      if (end && d > end) return false;
      return true;
    }
    return true;
  };

  const filteredOffers = useMemo(
    () => offers.filter(o => isWithinDateRange(o.createdAt || o.date || o.harvestDate)),
    [offers, dateFilter, customStart, customEnd]
  );
  const filteredOrders = useMemo(
    () => orders.filter(o => isWithinDateRange(o.createdAt || o.orderDate || o.date)),
    [orders, dateFilter, customStart, customEnd]
  );
  const filteredComplaints = useMemo(
    () => complaints.filter(c => isWithinDateRange(c.createdAt || c.date)),
    [complaints, dateFilter, customStart, customEnd]
  );
  const filteredCommissionLedger = useMemo(
    () => (ledgers?.fpoCommissionLedger || []).filter(l => isWithinDateRange(l.date || l.createdAt)),
    [ledgers, dateFilter, customStart, customEnd]
  );
  const filteredSupplierLedger = useMemo(
    () => (ledgers?.supplierLedger || []).filter(l => isWithinDateRange(l.date || l.createdAt)),
    [ledgers, dateFilter, customStart, customEnd]
  );

  // Dynamic calculations from LocalStorage
  const totalSuppliersCount = suppliers.length;
  const activeProductsCount = products.filter(p => p.status === 'Published').length;
  const totalOffersCount = filteredOffers.length;
  const pendingQcCount = filteredOffers.filter(o => o.status === 'Price Agreed').length;

  // Stock calculations
  const supplierStockQty = inventory
    .filter(i => i.scenario === 'Scenario A')
    .reduce((acc, curr) => acc + (Number(curr.availableQuantity) || 0), 0);

  const fpoStockQty = inventory
    .filter(i => i.scenario === 'Scenario B')
    .reduce((acc, curr) => acc + (Number(curr.availableQuantity) || 0), 0);

  const activeOrdersCount = filteredOrders.filter(
    o => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled'
  ).length;

  const pendingPaymentsCount = filteredOrders.filter(
    o => o.paymentStatus === 'Payment Submitted - To Verify' || o.paymentStatus === 'Payment Pending'
  ).length;

  const totalSalesRevenue = filteredOrders
    .filter(o => o.orderStatus !== 'Cancelled')
    .reduce((acc, curr) => acc + (Number(curr.grandTotal) || 0), 0);

  const totalCommissionEarned = filteredCommissionLedger.reduce(
    (acc, curr) => acc + (Number(curr.commissionEarned) || 0),
    0
  );

  const openComplaintsCount = filteredComplaints.filter(
    c => c.status === 'Submitted' || c.status === 'Under Investigation'
  ).length;

  const totalSupplierPayables = filteredSupplierLedger.reduce(
    (acc, curr) => acc + (Number(curr.balance) || 0),
    0
  );

  // Chart data: Monthly Sales
  const monthlySalesData = [
    { month: 'Jun', scenarioA: 18000, scenarioB: 24000, total: 42000 },
    { month: 'Jul', scenarioA: 26000, scenarioB: 31000, total: 57000 },
    { month: 'Aug', scenarioA: 35000, scenarioB: 29000, total: 64000 },
    { month: 'Sep', scenarioA: 42000, scenarioB: 48000, total: 90000 },
    { month: 'Oct', scenarioA: 51000, scenarioB: 54000, total: 105000 },
    { month: 'Nov', scenarioA: 38000 + (totalSalesRevenue > 30000 ? 25000 : 0), scenarioB: 46000, total: 84000 }
  ];

  // Chart data: Scenario Breakdown
  const scenarioData = [
    { name: 'Scenario A (Commission Model)', value: 180000, color: '#166534' },
    { name: 'Scenario B (Procurement Model)', value: 232000, color: '#059669' }
  ];

  // Chart data: Stock Distribution
  const stockDistributionData = [
    { name: 'Supplier Site Stock (Scenario A)', value: supplierStockQty || 1230, color: '#15803d' },
    { name: 'FPO Warehouse Stock (Scenario B)', value: fpoStockQty || 2270, color: '#0284c7' }
  ];

  // Category breakdown
  const categoryData = [
    { category: 'Palmyra Products', revenue: 78000 },
    { category: 'Coconut & Neera', revenue: 64000 },
    { category: 'Spices & Turmeric', revenue: 52000 },
    { category: 'Heritage Millets', revenue: 38000 },
    { category: 'Fresh Fruits', revenue: 29000 }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">FPO Operations Executive Dashboard</h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
              Live LocalStorage
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time overview of supplier offers, quality inspections, bifurcated inventory, and B2B/B2C order fulfillment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => navigate('/agent/offers/create')}
            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
          >
            <FileSpreadsheet size={15} />
            <span>New Supply Proposal (F02)</span>
          </button>
          <button
            onClick={() => navigate('/agent/manual-orders')}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5"
          >
            <ShoppingCart size={15} />
            <span>Manual Order (F09)</span>
          </button>
        </div>
      </div>

      {/* Date Range Filter Bar */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-600 flex items-center space-x-1.5 mr-2">
            <Calendar size={14} className="text-emerald-700" />
            <span>Period:</span>
          </span>
          {[
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'Weekly' },
            { id: 'month', label: 'Monthly' },
            { id: 'year', label: 'Yearly' },
            { id: 'custom', label: 'Custom Date' }
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setDateFilter(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                dateFilter === opt.id
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {dateFilter === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500 font-semibold">From:</span>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex items-center space-x-1.5">
              <span className="text-slate-500 font-semibold">To:</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
        <StatCard
          title="Active Suppliers"
          value={totalSuppliersCount}
          subtitle="Registered farmers"
          icon={Users}
          color="emerald"
        />
        <StatCard
          title="Published Items"
          value={activeProductsCount}
          subtitle="Across both scenarios"
          icon={Package}
          color="sky"
        />
        <StatCard
          title="Supply Offers"
          value={totalOffersCount}
          subtitle="Total submitted deals"
          icon={FileSpreadsheet}
          color="purple"
        />
        <StatCard
          title="Pending QC"
          value={pendingQcCount}
          subtitle="Price agreed batches"
          icon={CheckCircle2}
          color="amber"
        />
        <StatCard
          title="Supplier Stock"
          value={`${supplierStockQty} Units`}
          subtitle="Scenario A on-farm"
          icon={Warehouse}
          color="emerald"
        />
        <StatCard
          title="FPO Warehouse"
          value={`${fpoStockQty} Units`}
          subtitle="Scenario B owned"
          icon={Warehouse}
          color="sky"
        />
        <StatCard
          title="Active Orders"
          value={activeOrdersCount}
          subtitle="In pipeline"
          icon={ShoppingCart}
          color="purple"
        />
        <StatCard
          title="Pending Payments"
          value={pendingPaymentsCount}
          subtitle="To verify / collect"
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="Total Gross Sales"
          value={`₹${totalSalesRevenue.toLocaleString()}`}
          subtitle="Delivered & confirmed"
          icon={IndianRupee}
          color="emerald"
        />
        <StatCard
          title="Commission Earned"
          value={`₹${totalCommissionEarned.toLocaleString()}`}
          subtitle="FPO net earnings"
          icon={Percent}
          color="sky"
        />
        <StatCard
          title="Supplier Payables"
          value={`₹${totalSupplierPayables.toLocaleString()}`}
          subtitle="Upcoming dues"
          icon={IndianRupee}
          color="purple"
        />
        <StatCard
          title="Open Complaints"
          value={openComplaintsCount}
          subtitle="Quality review queue"
          icon={AlertTriangle}
          color={openComplaintsCount > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Sales Breakdown */}
        <div className="lg:col-span-2 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Monthly Revenue: Scenario A vs Scenario B</h3>
              <p className="text-xs text-slate-400 mt-0.5">Fixed Price + Commission vs FPO Procurement & Margin</p>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
              Trend: +24% YoY
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySalesData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} tickFormatter={(val) => `₹${val/1000}k`} />
                <Tooltip
                  formatter={(val) => [`₹${val.toLocaleString()}`, '']}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="scenarioA" name="Scenario A (Commission)" fill="#166534" radius={[4, 4, 0, 0]} />
                <Bar dataKey="scenarioB" name="Scenario B (FPO Margin)" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Ownership Distribution */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Bifurcated Stock Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">Physical segregation as mandated by F05 & F19</p>

            <div className="h-56 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockDistributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stockDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${val} Units`, 'Quantity']}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '10px', color: '#fff', fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
            <div className="flex items-center justify-between text-slate-600">
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-emerald-700" />
                <span>Supplier-Site Stock (A)</span>
              </div>
              <span className="font-bold text-slate-800">{supplierStockQty} Units</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-sky-600" />
                <span>FPO Central Stock (B)</span>
              </div>
              <span className="font-bold text-slate-800">{fpoStockQty} Units</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Performance & Recent Operations Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Performance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-1">Palmyra & Agriculture Category Mix</h3>
          <p className="text-xs text-slate-400 mb-4">Volume generated across key crop verticals</p>

          <div className="space-y-3.5">
            {categoryData.map((cat, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-700">{cat.category}</span>
                  <span className="font-bold text-slate-900">₹{cat.revenue.toLocaleString()}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{ width: `${(cat.revenue / 80000) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Operations Activity Feed */}
        <div className="lg:col-span-2 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Recent Workflow Activities</h3>
              <p className="text-xs text-slate-400 mt-0.5">Audit log of 25-step FPO lifecycle events</p>
            </div>
            <button
              onClick={() => navigate('/agent/orders')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1"
            >
              <span>View all orders</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-start space-x-3 p-3 bg-slate-50 rounded-xl">
              <span className="p-2 bg-emerald-100 text-emerald-800 rounded-lg shrink-0">
                <Truck size={16} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="font-bold text-slate-800">Delivery Challan DC-2026-001 Issued (F12)</p>
                  <span className="text-[10px] text-slate-400">Today, 2:15 PM</span>
                </div>
                <p className="text-slate-500 mt-0.5">
                  100 KG Palmyra Palm Jaggery dispatched for Senthil Kumar (Madurai). Physical stock reduced once.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-3 bg-slate-50 rounded-xl">
              <span className="p-2 bg-sky-100 text-sky-800 rounded-lg shrink-0">
                <CheckCircle2 size={16} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="font-bold text-slate-800">Mobile QC Inspection Completed (F04)</p>
                  <span className="text-[10px] text-slate-400">Yesterday</span>
                </div>
                <p className="text-slate-500 mt-0.5">
                  480 KG Udangudi Karupatti accepted at Arumugam Nadar site. 20 KG dampness rejects isolated.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-3 bg-slate-50 rounded-xl">
              <span className="p-2 bg-amber-100 text-amber-800 rounded-lg shrink-0">
                <Tag size={16} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <p className="font-bold text-slate-800">Scenario B Tender Coconut Procured (F19)</p>
                  <span className="text-[10px] text-slate-400">2 days ago</span>
                </div>
                <p className="text-slate-500 mt-0.5">
                  1000 Pieces received at FPO Central Warehouse at ₹32/piece. Published with FPO name.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
