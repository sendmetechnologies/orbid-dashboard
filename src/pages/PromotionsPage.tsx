import { useState } from 'react';
import { Ban, Megaphone, Plus, Send, Star } from 'lucide-react';
import { useApp } from '../state/store';
import type { BannerRecord, CampaignRecord, CouponRecord } from '../lib/types';
import type { BannerInput, CampaignInput, CouponInput, FlashSaleInput, NotificationInput, ReferralConfigInput } from '../lib/backend';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  FormRow,
  Modal,
  PageHeader,
  Panel,
  Select,
  TextArea,
  TextInput,
} from '../components/ui';
import { formatCount, formatNaira } from '../lib/format';

type View = 'coupons' | 'campaigns' | 'banners' | 'features' | 'flash' | 'notifications' | 'referrals';

function PromotionsView({ view }: { view: View }) {
  const { data, backend, attempt, toast } = useApp();
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponForm, setCouponForm] = useState({ code: '', type: 'Percent', value: '10', minPurchase: '25000', limit: '500', expires: '2027-01-31' });
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [campaignForm, setCampaignForm] = useState({ name: '', seller: data.vendors[0]?.name ?? '', format: 'Homepage sponsored', budget: '150000', dates: '24–31 Dec' });
  const [bannerOpen, setBannerOpen] = useState(false);
  const [bannerForm, setBannerForm] = useState({ title: '', subtitle: '', slot: 'Homepage hero', dates: '24 Dec–05 Jan' });
  const [flashOpen, setFlashOpen] = useState(false);
  const [flashForm, setFlashForm] = useState({ title: '', products: '10', discount: '10', window: 'Dec 28, 10:00–22:00' });
  const [notifForm, setNotifForm] = useState({ title: '', audience: 'All active customers', channel: 'Email + in-app', message: '' });
  const [referralConfig, setReferralConfig] = useState({ buyerReward: '', vendorReward: '', minOrder: '' });

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponForm.code.trim() || Number(couponForm.value) <= 0) {
      toast('Enter a coupon code and a positive value.', 'danger');
      return;
    }
    const input: CouponInput = {
      code: couponForm.code.trim().toUpperCase(),
      type: couponForm.type as CouponInput['type'],
      value: Number(couponForm.value),
      minPurchase: Number(couponForm.minPurchase) || 0,
      limit: Math.max(1, Number(couponForm.limit) || 1),
      expires: couponForm.expires,
    };
    const result = await attempt('Create coupon', 'BE-121', () => backend.promotions.createCoupon(input));
    if (result.ok) {
      setCouponOpen(false);
      setCouponForm({ code: '', type: 'Percent', value: '10', minPurchase: '25000', limit: '500', expires: '2027-01-31' });
    }
  };

  const toggleCoupon = async (coupon: CouponRecord) => {
    const next: CouponRecord['status'] = coupon.status === 'active' ? 'paused' : 'active';
    await attempt('Set coupon status', 'BE-122', () => backend.promotions.setCouponStatus(coupon.id, next));
  };

  const addCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignForm.name.trim()) { toast('Enter a campaign name.', 'danger'); return; }
    const input: CampaignInput = {
      name: campaignForm.name.trim(),
      seller: campaignForm.seller,
      format: campaignForm.format,
      budget: Number(campaignForm.budget) || 0,
      dates: campaignForm.dates,
    };
    const result = await attempt('Create campaign', 'BE-124', () => backend.promotions.createCampaign(input));
    if (result.ok) {
      setCampaignOpen(false);
      setCampaignForm({ ...campaignForm, name: '' });
    }
  };

  const decideCampaign = async (campaign: CampaignRecord, decision: 'live' | 'rejected') => {
    await attempt('Decide campaign', 'BE-125', () => backend.promotions.decideCampaign(campaign.id, decision));
  };

  const toggleBanner = async (banner: BannerRecord) => {
    await attempt('Set banner status', 'BE-128', () => backend.promotions.setBannerActive(banner.id, !banner.active));
  };

  const addBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerForm.title.trim()) { toast('Enter a banner title.', 'danger'); return; }
    const input: BannerInput = {
      title: bannerForm.title.trim(),
      subtitle: bannerForm.subtitle.trim(),
      slot: bannerForm.slot,
      dates: bannerForm.dates,
    };
    const result = await attempt('Create banner', 'BE-127', () => backend.promotions.createBanner(input));
    if (result.ok) {
      setBannerOpen(false);
      setBannerForm({ title: '', subtitle: '', slot: 'Homepage hero', dates: '24 Dec–05 Jan' });
    }
  };

  const toggleFeaturedProduct = async (productId: string) => {
    const product = data.products.find((p) => p.id === productId);
    if (!product) return;
    await attempt('Set featured product', 'BE-130', () => backend.promotions.setFeaturedProduct(product.id, !product.featured));
  };

  const toggleFeaturedVendor = async (vendorId: string) => {
    const vendor = data.vendors.find((v) => v.id === vendorId);
    if (!vendor) return;
    const next = !data.featuredVendors.includes(vendorId);
    await attempt('Set featured vendor', 'BE-131', () => backend.promotions.setFeaturedVendor(vendor.id, next));
  };

  const addFlashSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flashForm.title.trim()) { toast('Enter a flash sale title.', 'danger'); return; }
    const input: FlashSaleInput = {
      title: flashForm.title.trim(),
      products: Number(flashForm.products) || 0,
      discount: Number(flashForm.discount) || 0,
      window: flashForm.window,
    };
    const result = await attempt('Create flash sale', 'BE-133', () => backend.promotions.createFlashSale(input));
    if (result.ok) {
      setFlashOpen(false);
      setFlashForm({ ...flashForm, title: '' });
    }
  };

  const sendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifForm.title.trim() || !notifForm.message.trim()) { toast('Add a notification title and message.', 'danger'); return; }
    const input: NotificationInput = {
      title: notifForm.title.trim(),
      audience: notifForm.audience,
      channel: notifForm.channel,
      message: notifForm.message.trim(),
    };
    const result = await attempt('Send notification', 'BE-135', () => backend.promotions.sendNotification(input));
    if (result.ok) setNotifForm({ ...notifForm, title: '', message: '' });
  };

  const rewardReferral = async (id: string) => {
    const referral = data.referrals.find((r) => r.id === id);
    if (!referral) return;
    await attempt('Mark referral rewarded', 'BE-137', () => backend.promotions.markReferralRewarded(referral.id));
  };

  const saveReferralConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralConfig.buyerReward.trim() || !referralConfig.vendorReward.trim() || !referralConfig.minOrder.trim()) {
      toast('Enter buyer reward, vendor reward and minimum qualifying order values.', 'danger');
      return;
    }
    const input: ReferralConfigInput = {
      buyerReward: Number(referralConfig.buyerReward) || 0,
      vendorReward: Number(referralConfig.vendorReward) || 0,
      minOrder: Number(referralConfig.minOrder) || 0,
    };
    await attempt('Update referral programme', 'BE-138', () => backend.promotions.updateReferralConfig(input));
  };

  return (
    <div className="page">
      <PageHeader
        title={
          view === 'coupons' ? 'Coupons'
            : view === 'campaigns' ? 'Campaigns'
              : view === 'banners' ? 'Homepage banners'
                : view === 'features' ? 'Featured products & vendors'
                  : view === 'flash' ? 'Flash sales'
                    : view === 'notifications' ? 'Promotional notifications'
                      : 'Referral programme'
        }
        subtitle={
          view === 'coupons' ? 'Discount codes and coupons available at checkout.'
            : view === 'campaigns' ? 'Seller promotional campaigns and sponsored placements.'
              : view === 'banners' ? 'Promotional slides across homepage and category pages.'
                : view === 'features' ? 'Selected products and vendors shown on the marketplace.'
                  : view === 'flash' ? 'Time-limited flash sales across selected products.'
                    : view === 'notifications' ? 'Send promotional notifications to selected audiences.'
                      : 'Manage referral rewards and monitor referral activity.'
        }
        actions={
          view === 'coupons' ? <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setCouponOpen(true)}>New coupon</Button>
            : view === 'campaigns' ? <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setCampaignOpen(true)}>New campaign</Button>
              : view === 'banners' ? <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setBannerOpen(true)}>Add banner</Button>
                : view === 'flash' ? <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setFlashOpen(true)}>Create flash sale</Button>
                  : undefined
        }
      />

      {view === 'coupons' && (
        <Panel flush>
          {data.coupons.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Code</th><th>Type</th><th className="num">Value</th><th className="num">Min purchase</th><th>Usage</th><th>Expires</th><th>Status</th><th className="align-right">Action</th></tr></thead>
                <tbody>
                  {data.coupons.map((coupon) => (
                    <tr key={coupon.id}>
                      <td><strong className="mono">{coupon.code}</strong></td>
                      <td>{coupon.type}</td>
                      <td className="num">{coupon.type === 'Percent' ? `${coupon.value}%` : formatNaira(coupon.value)}</td>
                      <td className="num">{formatNaira(coupon.minPurchase)}</td>
                      <td>
                        <span>{formatCount(coupon.uses)} / {formatCount(coupon.limit)}</span>
                        <div className="mini-progress"><span style={{ width: `${Math.min(100, (coupon.uses / Math.max(1, coupon.limit)) * 100)}%` }} /></div>
                      </td>
                      <td>{coupon.expires}</td>
                      <td><Badge tone={coupon.status === 'active' ? 'success' : coupon.status === 'paused' ? 'warning' : 'neutral'} dot>{coupon.status}</Badge></td>
                      <td>{coupon.status !== 'expired' && <Button variant="ghost" size="sm" onClick={() => toggleCoupon(coupon)}>{coupon.status === 'active' ? 'Pause' : 'Activate'}</Button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No coupons loaded" description="Coupons and discount codes arrive via BE-120 (promotions.coupons) — pending backend connection." />}
        </Panel>
      )}

      {view === 'campaigns' && (
        <Panel flush>
          {data.campaigns.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Campaign</th><th>Seller</th><th>Format</th><th className="num">Budget</th><th>Dates</th><th>Status</th><th className="align-right">Action</th></tr></thead>
                <tbody>
                  {data.campaigns.map((campaign) => (
                    <tr key={campaign.id}>
                      <td><strong>{campaign.name}</strong><span className="muted block mono">{campaign.id}</span></td>
                      <td>{campaign.seller}</td>
                      <td>{campaign.format}</td>
                      <td className="num">{formatNaira(campaign.budget)}</td>
                      <td>{campaign.dates}</td>
                      <td><Badge tone={campaign.status === 'live' ? 'success' : campaign.status === 'pending' ? 'warning' : 'danger'} dot>{campaign.status}</Badge></td>
                      <td>
                        {campaign.status === 'pending' ? (
                          <div className="row-actions">
                            <Button variant="primary" size="sm" onClick={() => decideCampaign(campaign, 'live')}>Approve</Button>
                            <Button variant="ghost" size="sm" icon={<Ban size={14} />} onClick={() => decideCampaign(campaign, 'rejected')}>Reject</Button>
                          </div>
                        ) : <span className="muted">{campaign.status === 'live' ? 'Running' : 'Rejected'}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No campaigns loaded" description="Seller promotional campaigns arrive via BE-123 (promotions.campaigns) — pending backend connection." />}
        </Panel>
      )}

      {view === 'banners' && (
        data.banners.length ? (
          <div className="banner-list">
            {data.banners.map((banner) => (
              <article className="banner-item" key={banner.id}>
                <div className="banner-letter" aria-hidden="true">{banner.title.slice(0, 2).toUpperCase()}</div>
                <div className="banner-copy">
                  <strong>{banner.title}</strong>
                  <span>{banner.subtitle}</span>
                  <span className="muted block">{banner.slot} · {banner.dates}</span>
                </div>
                <div className="banner-actions">
                  <Badge tone={banner.active ? 'success' : 'neutral'} dot>{banner.active ? 'live' : 'paused'}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => toggleBanner(banner)}>{banner.active ? 'Pause' : 'Activate'}</Button>
                </div>
              </article>
            ))}
          </div>
        ) : <Panel><EmptyState title="No homepage banners loaded" description="Homepage banners arrive via BE-126 (promotions.banners) — pending backend connection." /></Panel>
      )}

      {view === 'features' && (
        <section className="split-grid">
          <Panel title="Featured products" subtitle="Selected products shown in homepage rails">
            {data.products.length ? (
              <ul className="feature-list">
                {data.products.slice(0, 8).map((product) => (
                  <li key={product.id}>
                    <div><strong>{product.title}</strong><span className="muted block">{product.vendor} · {formatNaira(product.price)}</span></div>
                    <Button variant={product.featured ? 'secondary' : 'ghost'} size="sm" icon={<Star size={14} fill={product.featured ? 'currentColor' : 'none'} />} onClick={() => toggleFeaturedProduct(product.id)}>
                      {product.featured ? 'Featured' : 'Feature'}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : <EmptyState title="No products loaded" description="Products eligible for featuring arrive via BE-129 (promotions.features) — pending backend connection." />}
          </Panel>
          <Panel title="Featured vendors" subtitle="Seller spotlights shown on the marketplace">
            {data.vendors.filter((v) => v.status === 'active').length ? (
              <ul className="feature-list">
                {data.vendors.filter((v) => v.status === 'active').map((vendor) => {
                  const featured = data.featuredVendors.includes(vendor.id);
                  return (
                    <li key={vendor.id}>
                      <div><strong>{vendor.name}</strong><span className="muted block">{vendor.category} · {vendor.state}</span></div>
                      <Button variant={featured ? 'secondary' : 'ghost'} size="sm" icon={<Star size={14} fill={featured ? 'currentColor' : 'none'} />} onClick={() => toggleFeaturedVendor(vendor.id)}>
                        {featured ? 'Featured' : 'Feature'}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : <EmptyState title="No vendors loaded" description="Vendors eligible for featuring arrive via BE-129 (promotions.features) — pending backend connection." />}
          </Panel>
        </section>
      )}

      {view === 'flash' && (
        <Panel flush>
          {data.flashSales.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Flash sale</th><th className="num">Products</th><th className="num">Discount</th><th>Window</th><th>Status</th></tr></thead>
                <tbody>
                  {data.flashSales.map((flash) => (
                    <tr key={flash.id}>
                      <td><strong>{flash.title}</strong><span className="muted block mono">{flash.id}</span></td>
                      <td className="num">{formatCount(flash.products)}</td>
                      <td className="num">{flash.discount}%</td>
                      <td>{flash.window}</td>
                      <td><Badge tone={flash.status === 'live' ? 'success' : flash.status === 'scheduled' ? 'warning' : 'neutral'} dot>{flash.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No flash sales loaded" description="The flash sale schedule arrives via BE-132 (promotions.flashSales) — pending backend connection." />}
        </Panel>
      )}

      {view === 'notifications' && (
        <section className="split-grid">
          <Panel title="Send promotional notification" subtitle="Sends route through BE-135 (promotions.sendNotification)">
            <form className="stack-form" onSubmit={sendNotification}>
              <Field label="Title" htmlFor="notif-title"><TextInput id="notif-title" value={notifForm.title} onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })} placeholder="e.g. Detty December weekend deals" /></Field>
              <FormRow>
                <Field label="Audience" htmlFor="notif-aud"><Select id="notif-aud" value={notifForm.audience} onChange={(e) => setNotifForm({ ...notifForm, audience: e.target.value })}>
                  <option>All active customers</option>
                  <option>Lagos buyers with open orders</option>
                  <option>Pending vendors</option>
                  <option>Affiliates & buyers</option>
                </Select></Field>
                <Field label="Channel" htmlFor="notif-chan"><Select id="notif-chan" value={notifForm.channel} onChange={(e) => setNotifForm({ ...notifForm, channel: e.target.value })}>
                  <option>Email + in-app</option>
                  <option>Email</option>
                  <option>Push</option>
                  <option>Email + push</option>
                </Select></Field>
              </FormRow>
              <Field label="Message" htmlFor="notif-msg"><TextArea id="notif-msg" rows={3} value={notifForm.message} onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })} placeholder="Message shown to the selected audience" /></Field>
              <Button type="submit" variant="primary" icon={<Send size={15} />}>Send notification</Button>
            </form>
          </Panel>
          <Panel title="Notification history" subtitle="Campaigns sent to audiences" flush>
            {data.notifications.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Notification</th><th>Audience</th><th>Channel</th><th className="num">Reach</th><th>Sent</th></tr></thead>
                  <tbody>
                    {data.notifications.map((n) => (
                      <tr key={n.id}>
                        <td><strong>{n.title}</strong><span className="muted block mono">{n.id}</span></td>
                        <td>{n.audience}</td>
                        <td>{n.channel}</td>
                        <td className="num">{formatCount(n.reach)}</td>
                        <td>{n.sentAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="No notifications sent" description="Sent notification history arrives via BE-134 (promotions.notifications) — pending backend connection." />}
          </Panel>
        </section>
      )}

      {view === 'referrals' && (
        <section className="split-grid">
          <Panel title="Referral programme settings" subtitle="Rewards applied to qualifying referrals">
            <form className="stack-form" onSubmit={saveReferralConfig}>
              <FormRow>
                <Field label="Buyer referral reward (₦)" htmlFor="ref-buyer"><TextInput id="ref-buyer" type="number" min="0" value={referralConfig.buyerReward} onChange={(e) => setReferralConfig({ ...referralConfig, buyerReward: e.target.value })} placeholder="e.g. 1000" /></Field>
                <Field label="Vendor referral reward (₦)" htmlFor="ref-vendor"><TextInput id="ref-vendor" type="number" min="0" value={referralConfig.vendorReward} onChange={(e) => setReferralConfig({ ...referralConfig, vendorReward: e.target.value })} placeholder="e.g. 5000" /></Field>
              </FormRow>
              <Field label="Minimum qualifying order (₦)" htmlFor="ref-min"><TextInput id="ref-min" type="number" min="0" value={referralConfig.minOrder} onChange={(e) => setReferralConfig({ ...referralConfig, minOrder: e.target.value })} placeholder="e.g. 25000" /></Field>
              <Button type="submit" variant="primary">Save referral programme</Button>
            </form>
            <div className="notice notice-info"><Megaphone size={14} aria-hidden="true" /> Current referral settings load via BE-136 and changes are saved through BE-138 (promotions.updateReferralConfig) — pending backend connection.</div>
          </Panel>
          <Panel title="Referral activity" subtitle="Recent referral records and reward status" flush>
            {data.referrals.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Referral</th><th>Referrer</th><th>Role</th><th className="num">Reward</th><th>Status</th><th className="align-right">Action</th></tr></thead>
                  <tbody>
                    {data.referrals.map((ref) => (
                      <tr key={ref.id}>
                        <td><strong>{ref.name}</strong><span className="muted block mono">{ref.code} · {ref.date}</span></td>
                        <td>{ref.referrer}</td>
                        <td>{ref.refereeRole}</td>
                        <td className="num">{formatNaira(ref.reward)}</td>
                        <td><Badge tone={ref.status === 'rewarded' ? 'success' : ref.status === 'qualified' ? 'info' : 'warning'} dot>{ref.status}</Badge></td>
                        <td>{ref.status === 'qualified' ? <Button variant="primary" size="sm" onClick={() => rewardReferral(ref.id)}>Mark rewarded</Button> : <span className="muted">{ref.status === 'rewarded' ? 'Paid' : 'Qualifying'}</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="No referral activity loaded" description="Referral records and rewards arrive via BE-136 (promotions.referrals) — pending backend connection." />}
          </Panel>
        </section>
      )}

      <Modal open={couponOpen} title="Create coupon" subtitle="Discount code · saved through BE-121" onClose={() => setCouponOpen(false)} footer={<><Button variant="ghost" onClick={() => setCouponOpen(false)}>Cancel</Button><Button variant="primary" type="submit" form="coupon-form">Create coupon</Button></>}>
        <form id="coupon-form" onSubmit={addCoupon} className="form-grid">
          <Field label="Coupon code" htmlFor="cp-code"><TextInput id="cp-code" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} placeholder="e.g. NEWYEAR15" /></Field>
          <FormRow>
            <Field label="Type" htmlFor="cp-type"><Select id="cp-type" value={couponForm.type} onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })}><option>Percent</option><option>Fixed</option></Select></Field>
            <Field label="Value" htmlFor="cp-val"><TextInput id="cp-val" type="number" min="1" value={couponForm.value} onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })} /></Field>
          </FormRow>
          <FormRow>
            <Field label="Min purchase (₦)" htmlFor="cp-min"><TextInput id="cp-min" type="number" min="0" value={couponForm.minPurchase} onChange={(e) => setCouponForm({ ...couponForm, minPurchase: e.target.value })} /></Field>
            <Field label="Usage limit" htmlFor="cp-limit"><TextInput id="cp-limit" type="number" min="1" value={couponForm.limit} onChange={(e) => setCouponForm({ ...couponForm, limit: e.target.value })} /></Field>
          </FormRow>
          <Field label="Expires" htmlFor="cp-exp"><TextInput id="cp-exp" type="date" value={couponForm.expires} onChange={(e) => setCouponForm({ ...couponForm, expires: e.target.value })} /></Field>
        </form>
      </Modal>

      <Modal open={campaignOpen} title="New promotional campaign" subtitle="Campaign setup · saved through BE-124" onClose={() => setCampaignOpen(false)} footer={<><Button variant="ghost" onClick={() => setCampaignOpen(false)}>Cancel</Button><Button variant="primary" type="submit" form="campaign-form">Create campaign</Button></>}>
        <form id="campaign-form" onSubmit={addCampaign} className="form-grid">
          <Field label="Campaign name" htmlFor="ad-name"><TextInput id="ad-name" value={campaignForm.name} onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })} placeholder="e.g. New Year home refresh" /></Field>
          <FormRow>
            <Field label="Seller" htmlFor="ad-seller"><Select id="ad-seller" value={campaignForm.seller} onChange={(e) => setCampaignForm({ ...campaignForm, seller: e.target.value })}>{data.vendors.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}</Select></Field>
            <Field label="Format" htmlFor="ad-format"><Select id="ad-format" value={campaignForm.format} onChange={(e) => setCampaignForm({ ...campaignForm, format: e.target.value })}><option>Homepage sponsored</option><option>Search boost</option><option>Category banner</option><option>Sponsored product</option></Select></Field>
          </FormRow>
          <FormRow>
            <Field label="Budget (₦)" htmlFor="ad-budget"><TextInput id="ad-budget" type="number" min="0" value={campaignForm.budget} onChange={(e) => setCampaignForm({ ...campaignForm, budget: e.target.value })} /></Field>
            <Field label="Dates" htmlFor="ad-dates"><TextInput id="ad-dates" value={campaignForm.dates} onChange={(e) => setCampaignForm({ ...campaignForm, dates: e.target.value })} /></Field>
          </FormRow>
        </form>
      </Modal>

      <Modal open={bannerOpen} title="Add homepage banner" subtitle="Customer-facing banner · saved through BE-127" onClose={() => setBannerOpen(false)} footer={<><Button variant="ghost" onClick={() => setBannerOpen(false)}>Cancel</Button><Button variant="primary" type="submit" form="banner-form">Add banner</Button></>}>
        <form id="banner-form" onSubmit={addBanner} className="form-grid">
          <Field label="Title" htmlFor="bn-title"><TextInput id="bn-title" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} placeholder="e.g. January essentials" /></Field>
          <Field label="Subtitle" htmlFor="bn-sub"><TextInput id="bn-sub" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} placeholder="Short supporting line" /></Field>
          <FormRow>
            <Field label="Slot" htmlFor="bn-slot"><Select id="bn-slot" value={bannerForm.slot} onChange={(e) => setBannerForm({ ...bannerForm, slot: e.target.value })}><option>Homepage hero</option><option>Homepage secondary</option><option>Category banner</option><option>Homepage strip</option></Select></Field>
            <Field label="Dates" htmlFor="bn-dates"><TextInput id="bn-dates" value={bannerForm.dates} onChange={(e) => setBannerForm({ ...bannerForm, dates: e.target.value })} /></Field>
          </FormRow>
        </form>
      </Modal>

      <Modal open={flashOpen} title="Create flash sale" subtitle="Time-limited sale window · saved through BE-133" onClose={() => setFlashOpen(false)} footer={<><Button variant="ghost" onClick={() => setFlashOpen(false)}>Cancel</Button><Button variant="primary" type="submit" form="flash-form">Schedule flash sale</Button></>}>
        <form id="flash-form" onSubmit={addFlashSale} className="form-grid">
          <Field label="Flash sale title" htmlFor="fs-title"><TextInput id="fs-title" value={flashForm.title} onChange={(e) => setFlashForm({ ...flashForm, title: e.target.value })} placeholder="e.g. New Year gadget rush" /></Field>
          <FormRow>
            <Field label="Products (count)" htmlFor="fs-products"><TextInput id="fs-products" type="number" min="1" value={flashForm.products} onChange={(e) => setFlashForm({ ...flashForm, products: e.target.value })} /></Field>
            <Field label="Discount (%)" htmlFor="fs-discount"><TextInput id="fs-discount" type="number" min="1" max="90" value={flashForm.discount} onChange={(e) => setFlashForm({ ...flashForm, discount: e.target.value })} /></Field>
          </FormRow>
          <Field label="Window" htmlFor="fs-window"><TextInput id="fs-window" value={flashForm.window} onChange={(e) => setFlashForm({ ...flashForm, window: e.target.value })} /></Field>
        </form>
      </Modal>
    </div>
  );
}

export function CouponsPage() {
  return <PromotionsView view="coupons" />;
}

export function CampaignsPage() {
  return <PromotionsView view="campaigns" />;
}

export function BannersPage() {
  return <PromotionsView view="banners" />;
}

export function FeaturesPage() {
  return <PromotionsView view="features" />;
}

export function FlashSalesPage() {
  return <PromotionsView view="flash" />;
}

export function NotificationsPage() {
  return <PromotionsView view="notifications" />;
}

export function ReferralsPage() {
  return <PromotionsView view="referrals" />;
}
