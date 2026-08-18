"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorNote, Field, Panel } from "./ui";
import { ImageUploader, type UploadedMedia } from "./ImageUploader";
import { EditorialBlocksField } from "./EditorialBlocksField";
import { MarqueeField } from "./MarqueeField";
import { clientApi, ClientApiError } from "@/lib/client-api";
import { assetUrl } from "@/lib/assets";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { EditorialBlock, HeroSlide, Settings } from "@/types/api";

type ErrorKey = "deliveryCharge" | "whatsappNumber" | "heading";
type Errors = Partial<Record<ErrorKey, string>>;

type TabId = "hero" | "sections" | "delivery";

const TABS: { id: TabId; label: string }[] = [
  { id: "hero", label: "Hero section" },
  { id: "sections", label: "Home sections" },
  { id: "delivery", label: "Delivery & payment" },
];

/**
 * Which tab owns each validation error, so a failed save can jump to the field
 * rather than leaving the admin staring at a tab with nothing wrong on it.
 */
const ERROR_TAB: Record<ErrorKey, TabId> = {
  heading: "hero",
  deliveryCharge: "delivery",
  whatsappNumber: "delivery",
};

/**
 * Store settings: the home page, the delivery charge, and the accounts
 * customers pay it into.
 *
 * Split across tabs because it had grown into one very long page — but it is
 * still a single form with a single Save. Tabs only change what is on screen,
 * so switching between them can never lose an edit, and one save writes the
 * lot. That is the whole reason these are tabs rather than separate screens.
 */
export function SettingsForm({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("hero");

  const [form, setForm] = useState({
    // Entered in rupees, stored as paisa.
    deliveryCharge: String(settings.deliveryCharge / 100),
    paymentInstructions: settings.paymentInstructions,
    whatsappNumber: settings.whatsappNumber,
  });

  const [easypaisa, setEasypaisa] = useState(settings.easypaisa);
  const [jazzcash, setJazzcash] = useState(settings.jazzcash);
  const [bank, setBank] = useState(settings.bank);

  const [hero, setHero] = useState({
    eyebrow: settings.hero.eyebrow,
    heading: settings.hero.heading,
    overlayOpacity: settings.hero.overlayOpacity,
    slideSeconds: settings.hero.slideSeconds,
  });
  // Slides carry `kind`, which the uploader sets from the mime it uploaded.
  const [slides, setSlides] = useState<UploadedMedia[]>(settings.hero.slides);
  const [editorial, setEditorial] = useState<EditorialBlock[]>(settings.editorial ?? []);
  const [marquee, setMarquee] = useState<string[]>(settings.home?.marquee ?? []);
  const [rows, setRows] = useState({
    featuredTitle: settings.home?.featuredTitle ?? "This season",
    featuredLinkLabel: settings.home?.featuredLinkLabel ?? "View all",
    newestTitle: settings.home?.newestTitle ?? "New in",
    newestLinkLabel: settings.home?.newestLinkLabel ?? "View all",
  });

  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  /** Every edit runs through here — with tabs, unsaved work can be off screen. */
  const touch = () => {
    setSaved(false);
    setDirty(true);
  };

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    touch();
  };

  const setHeroField = <K extends keyof typeof hero>(key: K, value: (typeof hero)[K]) => {
    setHero((prev) => ({ ...prev, [key]: value }));
    touch();
  };

  const setRowField = <K extends keyof typeof rows>(key: K, value: string) => {
    setRows((prev) => ({ ...prev, [key]: value }));
    touch();
  };

  function validate(): Errors {
    const next: Errors = {};
    if (!/^\d+(\.\d{1,2})?$/.test(form.deliveryCharge)) {
      next.deliveryCharge = "A charge in rupees, like 250 or 250.00. Use 0 for free delivery.";
    }
    // Only required if there is somewhere to pay — otherwise a customer is told
    // to send proof to nobody.
    const anyMethod = easypaisa.enabled || jazzcash.enabled || bank.enabled;
    if (anyMethod && form.whatsappNumber.replace(/\D/g, "").length < 10) {
      next.whatsappNumber = "Customers send their payment screenshot here, so this must be a real number.";
    }
    if (hero.heading.split("\n").length > 3) {
      next.heading = "Three lines at most — the hero statement is set very large.";
    }
    return next;
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    setSaved(false);

    const found = validate();
    setErrors(found);
    const keys = Object.keys(found) as ErrorKey[];
    if (keys.length > 0) {
      // Show the offending field rather than an error the admin cannot see.
      setTab(ERROR_TAB[keys[0]]);
      return;
    }

    setSaving(true);
    try {
      await clientApi.patch("/settings", {
        deliveryCharge: Math.round(parseFloat(form.deliveryCharge) * 100),
        paymentInstructions: form.paymentInstructions.trim(),
        whatsappNumber: form.whatsappNumber.trim(),
        easypaisa,
        jazzcash,
        bank,
        home: {
          // Blank rows are the admin's way of removing a line, so they are
          // dropped here rather than saved and filtered on the storefront.
          marquee: marquee.map((line) => line.trim()).filter(Boolean),
          featuredTitle: rows.featuredTitle.trim(),
          featuredLinkLabel: rows.featuredLinkLabel.trim(),
          newestTitle: rows.newestTitle.trim(),
          newestLinkLabel: rows.newestLinkLabel.trim(),
        },
        hero: {
          eyebrow: hero.eyebrow.trim(),
          heading: hero.heading.trim(),
          overlayOpacity: hero.overlayOpacity,
          slideSeconds: hero.slideSeconds,
          // `kind` is required by the API; anything without one predates video
          // support and can only be an image.
          slides: slides.map<HeroSlide>((slide) => ({
            kind: slide.kind ?? "image",
            url: slide.url,
            alt: slide.alt.trim(),
            publicId: slide.publicId,
          })),
        },
        editorial: editorial.map((block) => ({
          ...block,
          eyebrow: block.eyebrow.trim(),
          heading: block.heading.trim(),
          body: block.layout === "full-bleed" ? "" : block.body.trim(),
          linkLabel: block.linkLabel.trim(),
          linkHref: block.linkHref.trim(),
        })),
      });
      setSaved(true);
      setDirty(false);
      router.refresh();
    } catch (error) {
      setFormError(error instanceof ClientApiError ? error.message : "Could not save the settings.");
    } finally {
      setSaving(false);
    }
  }

  const chargePreview = /^\d+(\.\d{1,2})?$/.test(form.deliveryCharge)
    ? formatPrice(Math.round(parseFloat(form.deliveryCharge) * 100))
    : null;

  const errorTabs = new Set((Object.keys(errors) as ErrorKey[]).map((key) => ERROR_TAB[key]));

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto max-w-4xl">
      {/* Sticky so Save stays reachable however long a panel gets, and so the
          tab you are on is always visible. */}
      <div className="sticky top-0 z-30 -mx-1 mb-6 border-b border-line bg-canvas px-1 pt-1">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <nav className="-mb-px flex flex-wrap gap-6" aria-label="Settings sections">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={tab === item.id ? "page" : undefined}
                className={cn(
                  "min-h-11 border-b-2 px-0.5 text-[0.72rem] uppercase tracking-[0.18em] transition-colors",
                  tab === item.id
                    ? "border-gold text-gold"
                    : "border-transparent text-ash hover:text-ink",
                )}
              >
                {item.label}
                {errorTabs.has(item.id) && (
                  <span className="ml-2 text-danger" aria-label="has an error">
                    •
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4 pb-2">
            {dirty && !saving && (
              <span className="text-[0.72rem] uppercase tracking-[0.16em] text-warn">
                Unsaved changes
              </span>
            )}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save settings"}
            </Button>
          </div>
        </div>
      </div>

      {formError && (
        <div className="mb-6">
          <ErrorNote>{formError}</ErrorNote>
        </div>
      )}
      {saved && !formError && (
        <p className="mb-6 border-l-2 border-ok bg-ok/8 px-4 py-3 text-[0.88rem] text-ok">
          Settings saved. The storefront picks them up within a minute.
        </p>
      )}

      {/* Panels are unmounted rather than hidden, but every value lives in the
          state above — so switching tabs keeps edits, it only stops rendering
          them. */}
      {tab === "hero" && (
        <Panel className="space-y-6 px-6 py-7">
          <div>
            <h2 className="text-xl text-ink">Hero section</h2>
            <p className="mt-2 text-[0.82rem] text-ash">
              The full-screen panel at the top of the home page. Add several images or videos and
              they play one after another.
            </p>
          </div>

          <HeroPreview
            eyebrow={hero.eyebrow}
            heading={hero.heading}
            overlayOpacity={hero.overlayOpacity}
            slide={slides[0]}
          />

          <Field id="h-eyebrow" label="Small line above the heading">
            <input
              id="h-eyebrow"
              className="field"
              placeholder="Autumn — Winter 2026"
              value={hero.eyebrow}
              onChange={(e) => setHeroField("eyebrow", e.target.value)}
            />
          </Field>

          <Field
            id="h-heading"
            label="Heading"
            error={errors.heading}
            hint="Each line here becomes a line on the site. It always renders in capitals."
          >
            <textarea
              id="h-heading"
              rows={3}
              className="field resize-none"
              placeholder={"Made slowly.\nKept for decades."}
              value={hero.heading}
              onChange={(e) => setHeroField("heading", e.target.value)}
            />
          </Field>

          <Field
            id="h-seconds"
            label="Seconds per image"
            hint="Videos ignore this — they always play to the end before moving on."
          >
            <input
              id="h-seconds"
              type="number"
              min={2}
              max={60}
              className="field"
              value={hero.slideSeconds}
              onChange={(e) => setHeroField("slideSeconds", Number(e.target.value) || 6)}
            />
          </Field>

          <div>
            <label htmlFor="h-overlay" className="eyebrow mb-2.5 block">
              Overlay darkness — {hero.overlayOpacity}%
            </label>
            <input
              id="h-overlay"
              type="range"
              min={0}
              max={100}
              value={hero.overlayOpacity}
              onChange={(e) => setHeroField("overlayOpacity", Number(e.target.value))}
              className="w-full accent-[#a16207]"
            />
            <p className="mt-2 text-[0.78rem] text-ash">
              Darkens the media so the white text stays readable. Raise it for bright photographs.
            </p>
          </div>

          <div>
            <p className="eyebrow mb-2.5">Slides</p>
            <ImageUploader
              value={slides}
              onChange={(next) => {
                setSlides(next);
                touch();
              }}
              max={6}
              allowVideo
              purpose="hero"
              altFallback=""
            />
          </div>
        </Panel>
      )}

      {tab === "sections" && (
        <div className="space-y-6">
          <Panel className="space-y-6 px-6 py-7">
            <div>
              <h2 className="text-xl text-ink">Scrolling band</h2>
              <p className="mt-2 text-[0.82rem] text-ash">
                The thin strip of words that scrolls sideways just below the hero. Keep each line
                short — they read as one continuous line on the page.
              </p>
            </div>

            <MarqueeField
              value={marquee}
              onChange={(next) => {
                setMarquee(next);
                touch();
              }}
            />
          </Panel>

          <Panel className="space-y-6 px-6 py-7">
            <div>
              <h2 className="text-xl text-ink">Product rows</h2>
              <p className="mt-2 text-[0.82rem] text-ash">
                The two grids of products on the home page and the heading over each. Both rows
                fill themselves — the first from products marked featured, the second from the most
                recently added — so only the words are set here.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="featured-title"
                label="First row heading"
                hint="Over the featured products, under the collection tiles."
              >
                <input
                  id="featured-title"
                  className="field"
                  placeholder="This season"
                  value={rows.featuredTitle}
                  onChange={(event) => setRowField("featuredTitle", event.target.value)}
                />
              </Field>
              <Field id="featured-link" label="Its link text">
                <input
                  id="featured-link"
                  className="field"
                  placeholder="View all"
                  value={rows.featuredLinkLabel}
                  onChange={(event) => setRowField("featuredLinkLabel", event.target.value)}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="newest-title"
                label="Second row heading"
                hint="Over the newest pieces, at the foot of the page."
              >
                <input
                  id="newest-title"
                  className="field"
                  placeholder="New in"
                  value={rows.newestTitle}
                  onChange={(event) => setRowField("newestTitle", event.target.value)}
                />
              </Field>
              <Field id="newest-link" label="Its link text">
                <input
                  id="newest-link"
                  className="field"
                  placeholder="View all"
                  value={rows.newestLinkLabel}
                  onChange={(event) => setRowField("newestLinkLabel", event.target.value)}
                />
              </Field>
            </div>

            <p className="text-[0.78rem] text-ash">
              Both links go to the collections page. A row with no products in it is skipped
              entirely, heading and all.
            </p>
          </Panel>

          <Panel className="space-y-6 px-6 py-7">
            <div>
              <h2 className="text-xl text-ink">Photographic bands</h2>
              <p className="mt-2 text-[0.82rem] text-ash">
                The picture sections between the two product rows. Up to three, shown in this
                order.
              </p>
            </div>

            <EditorialBlocksField
              value={editorial}
              onChange={(next) => {
                setEditorial(next);
                touch();
              }}
            />
          </Panel>
        </div>
      )}

      {tab === "delivery" && (
        <div className="space-y-6">
          <Panel className="space-y-6 px-6 py-7">
            <div>
              <h2 className="text-xl text-ink">Delivery charge</h2>
              <p className="mt-2 text-[0.82rem] text-ash">
                One flat charge, added to every order. Customers pay this in advance; the garments
                are collected cash on delivery.
              </p>
            </div>

            <Field
              id="s-charge"
              label="Charge"
              error={errors.deliveryCharge}
              hint={chargePreview ? `Shown to customers as ${chargePreview}.` : "In rupees."}
            >
              <input
                id="s-charge"
                inputMode="decimal"
                className="field"
                value={form.deliveryCharge}
                onChange={(e) => set("deliveryCharge", e.target.value)}
              />
            </Field>

            <div className="border-t border-line pt-6">
              <p className="text-[0.85rem] leading-relaxed text-stone">
                After checkout the customer lands on their own order page showing{" "}
                <span className="text-ink">{chargePreview ?? "the delivery charge"}</span> due now,
                the garment total due on delivery, and whichever accounts you switch on below. An
                order cannot be confirmed until you record the payment on the order itself.
              </p>

              {(easypaisa.enabled || jazzcash.enabled || bank.enabled) === false && (
                <p className="mt-4 border-l-2 border-warn bg-warn/8 px-4 py-3 text-[0.85rem] text-warn">
                  No payment method is switched on, so customers will be given nowhere to send the
                  charge.
                </p>
              )}
            </div>
          </Panel>

          <Panel className="space-y-6 px-6 py-7">
            <div>
              <h2 className="text-xl text-ink">Payment instructions</h2>
              <p className="mt-2 text-[0.82rem] text-ash">
                Shown above the account details on the customer&apos;s order page, and in the order
                email. Use it for your own rules — a deadline to pay, what to write in the
                reference, anything else.
              </p>
            </div>

            <Field id="s-instructions" label="Instructions">
              <textarea
                id="s-instructions"
                rows={5}
                className="field resize-none"
                placeholder="Transfer the delivery charge to any account below, then send us the screenshot on WhatsApp with your order number."
                value={form.paymentInstructions}
                onChange={(e) => set("paymentInstructions", e.target.value)}
              />
            </Field>

            <Field
              id="s-whatsapp"
              label="WhatsApp number for payment proof"
              error={errors.whatsappNumber}
              hint="Customers tap through to this number with their order number already filled in."
            >
              <input
                id="s-whatsapp"
                className="field"
                placeholder="0300 1234567"
                value={form.whatsappNumber}
                onChange={(e) => set("whatsappNumber", e.target.value)}
              />
            </Field>
          </Panel>

          <WalletPanel
            idPrefix="ep"
            title="EasyPaisa"
            value={easypaisa}
            onChange={(next) => {
              setEasypaisa(next);
              touch();
            }}
          />

          <WalletPanel
            idPrefix="jc"
            title="JazzCash"
            value={jazzcash}
            onChange={(next) => {
              setJazzcash(next);
              touch();
            }}
          />

          <Panel className="space-y-6 px-6 py-7">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-xl text-ink">Bank transfer</h2>
              <Toggle
                label="Show to customers"
                checked={bank.enabled}
                onChange={(enabled) => {
                  setBank({ ...bank, enabled });
                  touch();
                }}
              />
            </div>

            <Field id="bk-name" label="Bank name">
              <input
                id="bk-name"
                className="field"
                placeholder="Meezan Bank"
                value={bank.bankName}
                onChange={(e) => {
                  setBank({ ...bank, bankName: e.target.value });
                  touch();
                }}
              />
            </Field>

            <Field id="bk-title" label="Account title">
              <input
                id="bk-title"
                className="field"
                value={bank.accountTitle}
                onChange={(e) => {
                  setBank({ ...bank, accountTitle: e.target.value });
                  touch();
                }}
              />
            </Field>

            <Field id="bk-number" label="Account number">
              <input
                id="bk-number"
                className="field"
                value={bank.accountNumber}
                onChange={(e) => {
                  setBank({ ...bank, accountNumber: e.target.value });
                  touch();
                }}
              />
            </Field>

            <Field id="bk-iban" label="IBAN">
              <input
                id="bk-iban"
                className="field"
                placeholder="PK00MEZN0000000000000000"
                value={bank.iban}
                onChange={(e) => {
                  setBank({ ...bank, iban: e.target.value });
                  touch();
                }}
              />
            </Field>
          </Panel>
        </div>
      )}
    </form>
  );
}

/**
 * A scaled-down stand-in for the real hero.
 *
 * Overlay darkness is a meaningless number on its own — this is the one place
 * the form has to show its work. Deliberately approximate: it borrows the
 * storefront's gradient and left-bottom copy placement, not its fonts.
 */
function HeroPreview({
  eyebrow,
  heading,
  overlayOpacity,
  slide,
}: {
  eyebrow: string;
  heading: string;
  overlayOpacity: number;
  slide?: UploadedMedia;
}) {
  const scrim = `linear-gradient(to top, rgba(0,0,0,${overlayOpacity / 100}) 0%, rgba(0,0,0,${
    (overlayOpacity / 100) * 0.23
  }) 55%, rgba(0,0,0,${(overlayOpacity / 100) * 0.38}) 100%)`;

  return (
    <div className="relative h-56 overflow-hidden border border-black/10 bg-stone/20">
      {slide ? (
        slide.kind === "video" ? (
          <video
            src={assetUrl(slide.url)}
            muted
            playsInline
            preload="metadata"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={assetUrl(slide.url)}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        )
      ) : (
        <div className="absolute inset-0 grid place-items-center text-[0.8rem] text-ash">
          No slides yet — the storefront shows its built-in photograph.
        </div>
      )}

      <div aria-hidden className="absolute inset-0" style={{ background: scrim }} />

      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        <p className="text-[0.6rem] uppercase tracking-[0.16em]">{eyebrow}</p>
        <p className="mt-2 text-xl uppercase leading-tight">
          {heading.split("\n").map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}

function WalletPanel({
  idPrefix,
  title,
  value,
  onChange,
}: {
  idPrefix: string;
  title: string;
  value: { enabled: boolean; accountTitle: string; number: string };
  onChange: (next: { enabled: boolean; accountTitle: string; number: string }) => void;
}) {
  return (
    <Panel className="space-y-6 px-6 py-7">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl text-ink">{title}</h2>
        {/* Switching a method off hides it from customers without wiping what
            was typed, so it can be turned back on unchanged. */}
        <Toggle
          label="Show to customers"
          checked={value.enabled}
          onChange={(enabled) => onChange({ ...value, enabled })}
        />
      </div>

      <Field id={`${idPrefix}-title`} label="Account title">
        <input
          id={`${idPrefix}-title`}
          className="field"
          value={value.accountTitle}
          onChange={(e) => onChange({ ...value, accountTitle: e.target.value })}
        />
      </Field>

      <Field id={`${idPrefix}-number`} label="Account number">
        <input
          id={`${idPrefix}-number`}
          className="field"
          placeholder="0300 1234567"
          value={value.number}
          onChange={(e) => onChange({ ...value, number: e.target.value })}
        />
      </Field>
    </Panel>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3 text-[0.82rem] text-stone">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[#a16207]"
      />
      {label}
    </label>
  );
}
