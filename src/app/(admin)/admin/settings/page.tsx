import { RefreshCw } from 'lucide-react';
import { brand } from '@/config/brand';
import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';

export default function SettingsPage() {
  return (
    <div>
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-deep">Configuration</p>
        <h1 className="mt-2 font-display text-4xl text-sapphire">Settings</h1>
        <p className="mt-1 text-sm text-muted">White-label identity and operational defaults.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div><h2 className="font-display text-2xl text-sapphire">Brand identity</h2><p className="text-xs text-muted">Build-time configuration</p></div>
            <Badge tone="rose">White-label</Badge>
          </CardHeader>
          <CardBody className="space-y-4">
            <Field label="Product name" htmlFor="brand-name" hint="Change NEXT_PUBLIC_BRAND_NAME and rebuild to rebrand."><Input id="brand-name" defaultValue={brand.name} readOnly /></Field>
            <Field label="Short name" htmlFor="brand-short"><Input id="brand-short" defaultValue={brand.shortName} readOnly /></Field>
            <Field label="Tagline" htmlFor="brand-tagline"><Input id="brand-tagline" defaultValue={brand.tagline} readOnly /></Field>
            <Field label="Legal name" htmlFor="brand-legal"><Input id="brand-legal" defaultValue={brand.legalName} readOnly /></Field>
            <Field label="Support email" htmlFor="brand-email"><Input id="brand-email" defaultValue={brand.supportEmail} readOnly /></Field>
            <div className="flex items-center gap-2 border-t border-hairline pt-4 text-xs text-muted"><RefreshCw size={14} aria-hidden="true" /> Rebuild required after changing environment values</div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><h2 className="font-display text-2xl text-sapphire">Operations</h2></CardHeader>
          <CardBody className="space-y-4">
            <Field label="Service city" htmlFor="op-city"><Input id="op-city" defaultValue={brand.city} readOnly /></Field>
            <Field label="Commission model" htmlFor="op-commission"><Input id="op-commission" value="Fixed fee + percentage" readOnly /></Field>
            <Field label="Payout cycle" htmlFor="op-payout"><Input id="op-payout" value="Weekly (Mon–Sun)" readOnly /></Field>
            <Field label="Timezone" htmlFor="op-tz"><Input id="op-tz" value="Asia/Jakarta (UTC+7)" readOnly /></Field>
            <Field label="Currency" htmlFor="op-currency"><Input id="op-currency" value="IDR · integer rupiah" readOnly className="tabular" /></Field>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
