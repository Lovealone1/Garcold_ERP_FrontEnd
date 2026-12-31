"use client";
import { apiErrorMessage } from "@/lib/apiError";
import MobilePagination from "@/components/ui/MobilePagination";
import Dropdown, { DropdownOption } from "@/components/ui/Dropdown";


import { useMemo, useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { MaterialIcon } from "@/components/ui/material-icon";

import VentaView from "@/features/ventas/ViewDetalleVentas";
import PagoVentaModal from "@/features/ventas/PagoVentaModal";
import FacturaPreviewModal from "@/features/factura/FacturaPreviewModal";

import { useVentas } from "@/hooks/ventas/useVentas";
import { useDeleteVenta } from "@/hooks/ventas/useDeleteVenta";
import { getSaleById } from "@/services/sales/sale.api";

import type { Sale } from "@/types/sale";
import type { DateRange } from "react-day-picker";
import DateRangePicker from "@/components/ui/DateRangePicker/DateRangePicker";
import { toApiDate } from "@/lib/period/period";
import { saleStatusOptions } from "@/lib/saleStatuses";
import { useNotifications } from "@/components/providers/NotificationsProvider";
import ModalOverlay from "@/components/ui/ModalOverlay";
const FRAME_BG = "color-mix(in srgb, var(--tg-bg) 90%, #fff 3%)";
const OUTER_BG = "color-mix(in srgb, var(--tg-bg) 55%, #000 45%)";
const INNER_BG = "color-mix(in srgb, var(--tg-bg) 95%, #fff 2%)";
const PILL_BG = "color-mix(in srgb, var(--tg-card-bg) 60%, #000 40%)";
const ACTION_BG = "color-mix(in srgb, var(--tg-primary) 28%, transparent)";
const BORDER = "var(--tg-border)";
const MUTED_BG = "color-mix(in srgb, var(--tg-muted) 28%, transparent)";

const pill =
    "min-w-[90px] h-8 px-2.5 rounded-md grid place-items-center text-[13px] text-white/90 border";

const actionBtn =
    "tap-target h-8 w-8 grid place-items-center rounded-full text-[var(--tg-primary)] hover:opacity-90 focus:outline-none";

const DPR_MOBILE =
    "[&_input]:h-10 [&_input]:w-full [&_input]:rounded-l-md [&_input]:border [&_input]:border-tg " +
    "[&_input]:bg-tg-card [&_input]:px-3 [&_input]:text-[14px] [&_input]:text-tg-card " +
    "[&_button]:h-10 [&_button]:w-10 [&_button]:rounded-r-md [&_button]:p-0 " +
    "[&_button]:border [&_button]:border-l-0 [&_button]:border-tg [&_button]:bg-tg-card " +
    "[&_button_svg]:!m-0 inline-flex w-full";

const money = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
});

const clip = (s?: string | null, n = 24) =>
    (s ?? "—").length > n ? `${(s as string).slice(0, n)}…` : s ?? "—";

const GRID_COLS = "30px 220px 1fr 150px 170px 170px 208px";
const HEADER_COLS = "160px 220px 1fr 160px 170px 240px 40px";

function Dot({ color }: { color: string }) {
    return <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: color }} />;
}

function HeaderRow() {
    return (
        <div
            className="hidden sm:grid items-center gap-3 mb-2 font-extrabold mx-2"
            style={{ gridTemplateColumns: HEADER_COLS }}
        >
            <span />
            <span className="text-white">Cliente</span>
            <span className="text-white text-right">Total</span>
            <span className="text-white text-right">Saldo</span>
            <span className="text-white text-right">Fecha</span>
            <span className="text-white text-right">Acciones</span>
        </div>
    );
}

/* ===========================================================
                     ROW DE VENTA
=========================================================== */
function SaleRow({
    v,
    onView,
    onPay,
    onPreview,
    onDelete,
}: {
    v: Sale;
    onView: (row: Sale) => void;
    onPay: (row: Sale) => void;
    onPreview: (id: number) => void;
    onDelete: (row: Sale) => void;
}) {
    const status = (v.status || "").toLowerCase();
    const isCanceled = status.includes("cancel");
    const isCredit = status.includes("credito") || status.includes("crédito");
    const hasBalance = (v.remaining_balance ?? 0) > 0;

    const dotColor = isCanceled ? "#7a1010" : hasBalance || isCredit ? "#d97706" : "var(--tg-primary)";
    const canPay = !isCanceled && hasBalance;

    return (
        <div className="relative rounded-xl border shadow-sm" style={{ background: OUTER_BG, borderColor: BORDER }}>
            {/* Desktop */}
            <div className="hidden sm:block mx-1.5 my-2 rounded-md px-3 py-2.5" style={{ background: INNER_BG }}>
                <div className="grid items-center gap-3" style={{ gridTemplateColumns: GRID_COLS }}>
                    <div className="grid place-items-center">
                        <Dot color={dotColor} />
                    </div>

                    <div className="flex items-center gap-2 min-w-0">
                        <div className={`${pill} font-extrabold`} style={{ background: PILL_BG, borderColor: BORDER }}>
                            {v.id}
                        </div>
                        <div className="text-[13px] text-white/90 truncate">{clip(v.customer, 42)}</div>
                    </div>

                    <div
                        className={`${pill} max-w-[260px] min-w-[200px] truncate`}
                        style={{ background: PILL_BG, borderColor: BORDER }}
                    >
                        {clip(v.bank, 24)}
                    </div>

                    <div className={`${pill} font-semibold text-right`} style={{ background: PILL_BG, borderColor: BORDER }}>
                        {money.format(v.total)}
                    </div>

                    <div className={`${pill} font-semibold text-right`} style={{ background: PILL_BG, borderColor: BORDER }}>
                        {money.format(v.remaining_balance)}
                    </div>

                    <div className={`${pill} text-center`} style={{ background: PILL_BG, borderColor: BORDER }}>
                        {format(new Date(v.created_at), "dd MMM yyyy", { locale: es })}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                        <button className={actionBtn} style={{ background: ACTION_BG }} onClick={() => onView(v)}>
                            <MaterialIcon name="visibility" size={18} />
                        </button>

                        <button className={actionBtn} style={{ background: ACTION_BG }} onClick={() => onPreview(v.id)}>
                            <MaterialIcon name="download" size={18} />
                        </button>

                        <button
                            className={`${actionBtn} ${canPay ? "" : "opacity-50 cursor-not-allowed text-tg-muted"}`}
                            style={{ background: canPay ? ACTION_BG : MUTED_BG }}
                            onClick={() => canPay && onPay(v)}
                        >
                            <MaterialIcon name="payments" size={18} />
                        </button>

                        <button
                            className="tap-target h-8 w-8 grid place-items-center rounded-full"
                            style={{ background: "#7a1010" }}
                            onClick={() => onDelete(v)}
                        >
                            <MaterialIcon name="delete" size={16} className="text-[#ff4d4f]" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile */}
            <div className="mobile-record-card sm:hidden mx-2.5 my-3 rounded-md px-3 py-3" style={{ background: INNER_BG }}>
                <div className="relative flex flex-col gap-3">
                    <span className="absolute left-0 top-1"><Dot color={dotColor} /></span>

                    <div className="w-full min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2 min-w-0 pl-5">
                            <span
                                className={`${pill} !h-6 !min-w-[64px] !text-[12px]`}
                                style={{ background: PILL_BG, borderColor: BORDER }}
                            >
                                {v.id}
                            </span>
                            <span className="text-base leading-6 font-extrabold [overflow-wrap:anywhere]">{v.customer}</span>
                        </div>

                        <div className="mobile-record-details mt-3 grid grid-cols-2 gap-2">
                            <div className={`${pill} !h-auto px-2 py-1 text-center`} style={{ background: PILL_BG, borderColor: BORDER }}>
                                <div className="uppercase opacity-70 text-[11px]">Método</div>
                                <div className="font-medium truncate">{v.bank || "—"}</div>
                            </div>

                            <div className={`${pill} !h-auto px-2 py-1 text-center`} style={{ background: PILL_BG, borderColor: BORDER }}>
                                <div className="uppercase opacity-70 text-[11px]">Total</div>
                                <div className="font-semibold">{money.format(v.total)}</div>
                            </div>

                            <div className={`${pill} !h-auto px-2 py-1 text-center`} style={{ background: PILL_BG, borderColor: BORDER }}>
                                <div className="uppercase opacity-70 text-[11px]">Saldo</div>
                                <div className="font-semibold">{money.format(v.remaining_balance)}</div>
                            </div>
                        </div>

                        <div className="mt-1 text-[12px] opacity-80">
                            {format(new Date(v.created_at), "dd MMM yyyy", { locale: es })}
                        </div>
                    </div>

                    <div className="mobile-record-actions w-full flex flex-wrap items-center justify-end gap-2 border-t border-tg pt-3">
                        <button className={actionBtn} style={{ background: ACTION_BG }} onClick={() => onView(v)}>
                            <MaterialIcon name="visibility" size={18} />
                        </button>

                        <button className={actionBtn} style={{ background: ACTION_BG }} onClick={() => onPreview(v.id)}>
                            <MaterialIcon name="download" size={18} />
                        </button>

                        <button
                            className={`${actionBtn} ${hasBalance && !isCanceled ? "" : "opacity-50 cursor-not-allowed text-tg-muted"}`}
                            style={{ background: hasBalance && !isCanceled ? ACTION_BG : MUTED_BG }}
                            onClick={() => hasBalance && !isCanceled && onPay(v)}
                        >
                            <MaterialIcon name="payments" size={18} />
                        </button>

                        <button
                            className="tap-target h-8 w-8 grid place-items-center rounded-full"
                            style={{ background: "#7a1010" }}
                            onClick={() => onDelete(v)}
                        >
                            <MaterialIcon name="delete" size={16} className="text-[#ff4d4f]" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ===========================================================
                     PÁGINA PRINCIPAL
=========================================================== */

export default function VentasPage() {

    const router = useRouter();
    const { success, error } = useNotifications();

    const {
        items,
        page,
        setPage,
        pageSize,
        total,
        totalPages,
        loading,
        error: loadError,
        reload,
        filters,
        setFilters,
        totalFiltrado,
        options: saleOptions,
    } = useVentas({}, 8);

    // The date range filters the table on this screen; the header period
    // selector belongs to the dashboard and does not reach here.
    const [range, setRange] = useState<DateRange | undefined>();
    // Use the exact names present in sales, including legacy credit statuses.
    const estadoOptions = saleStatusOptions(saleOptions.statuses);
    const bancos: string[] = saleOptions.banks;

    const handleSearch = (v: string) => setFilters((f) => ({ ...f, q: v }));
    const handleEstado = (v: string) => setFilters((f) => ({ ...f, estado: v || undefined }));
    const handleBanco = (v: string) => setFilters((f) => ({ ...f, banco: v || undefined }));

    const handleRange = (r?: DateRange) => {
        setRange(r);
        // Bare dates: the API reads one as the whole day in Bogota.
        const from = toApiDate(r?.from) ?? undefined;
        const to = toApiDate(r?.to ?? r?.from) ?? undefined;
        setFilters((f) => ({ ...f, from, to }));
    };

    const clearFilters = () => {
        setRange(undefined);
        setFilters({});
    };

    const handlePageChange = (target: number) => {
        if (target <= 0 || target > totalPages || target === page) return;
        setPage(target);
    };

    const fromRow = useMemo(() => (total === 0 ? 0 : (page - 1) * pageSize + 1), [page, pageSize, total]);
    const toRow = useMemo(() => Math.min(page * pageSize, total || 0), [page, pageSize, total]);

    const [start, end] = useMemo(() => {
        const win = 5;
        if (totalPages <= win) return [1, totalPages] as const;
        const s = Math.max(1, Math.min(page - 2, totalPages - (win - 1)));
        return [s, s + (win - 1)] as const;
    }, [page, totalPages]);

    const [openView, setOpenView] = useState(false);
    const [ventaSel, setVentaSel] = useState<Sale | null>(null);

    const [openPay, setOpenPay] = useState(false);
    const [ventaPay, setVentaPay] = useState<Sale | null>(null);

    const { deleteVenta, loading: deleting } = useDeleteVenta();
    const [openDelete, setOpenDelete] = useState(false);
    const [ventaDel, setVentaDel] = useState<Sale | null>(null);

    const [openPreview, setOpenPreview] = useState(false);
    const [previewVentaId, setPreviewVentaId] = useState<number | null>(null);

    async function handlePaid(ventaId: number) {
        const currentPage = page;
        const fresh = await getSaleById(ventaId);
        setVentaPay(fresh);
        if (openView && ventaSel?.id === ventaId) setVentaSel(fresh);
        await reload();
        setPage(Math.min(currentPage, totalPages || 1));
        success("Venta actualizada");
    }

    return (
        <div className="mobile-list-page h-full flex flex-col min-h-0">
            {/* DESKTOP TOOLBAR */}
            <div className="hidden sm:flex mb-3 items-center justify-between gap-3">
                <div className="flex items-center gap-3 w-full max-w-[440px]">
                    <label className="relative flex h-10 w-full">
                        <span className="absolute inset-y-0 left-3 flex items-center text-tg-muted pointer-events-none">
                            <MaterialIcon name="search" size={18} />
                        </span>
                        <input
                            type="search"
                            placeholder="Buscar venta por cliente, método o #..."
                            className="h-10 w-full rounded-md border border-tg bg-tg-card text-tg-card pl-9 pr-3 focus:outline-none"
                            value={filters.q ?? ""}
                            onChange={(e) => handleSearch(e.target.value)}
                        />
                    </label>

                    {/* TOTAL VENTAS – DESKTOP */}
                    {loading ? (
                        <span className="h-7 w-44 rounded-full border border-tg bg-black/10 animate-pulse" />
                    ) : (
                        <span
                            className="inline-flex items-center h-8 px-3 rounded-full border border-tg bg-[color-mix(in_srgb,var(--panel-bg)_92%,transparent)] text-[13px] w-full justify-between"
                            title="Total ventas filtradas"
                        >
                            <span className="opacity-70 whitespace-nowrap">Total ventas</span>
                            <span className="font-semibold text-tg whitespace-nowrap">
                                {money.format(totalFiltrado)}
                            </span>
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Dropdown
                        aria-label="Estado de venta"
                        value={filters.estado ?? ""}
                        onChange={(e) => handleEstado(e.target.value)}
                        className="h-10 min-w-[160px] rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted focus:outline-none"
                    >
                        <DropdownOption value="">Estado</DropdownOption>
                        {estadoOptions.map((nombre) => (
                            <DropdownOption key={nombre} value={nombre}>
                                {nombre}
                            </DropdownOption>
                        ))}
                    </Dropdown>

                    <Dropdown aria-label="Banco"
                        value={filters.banco ?? ""}
                        onChange={(e) => handleBanco(e.target.value)}
                        className="h-10 min-w-[180px] rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted focus:outline-none"
                    >
                        <DropdownOption value="">{filters.banco ? "Banco" : "Método pago"}</DropdownOption>
                        {bancos.map((nombre) => (
                            <DropdownOption key={nombre} value={nombre}>
                                {nombre}
                            </DropdownOption>
                        ))}
                    </Dropdown>

                    <DateRangePicker value={range} onChange={handleRange} />

                    <button
                        onClick={clearFilters}
                        className="h-10 rounded-md px-3 text-sm border border-tg bg-[var(--panel-bg)]"
                    >
                        Limpiar filtros
                    </button>

                    <button
                        onClick={() => router.push("/comercial/ventas/crear")}
                        className="h-10 rounded-md px-4 text-sm font-extrabold shadow-sm inline-flex items-center gap-2"
                        style={{ background: "var(--tg-primary)", color: "#fff" }}
                    >
                        <MaterialIcon name="add_circle" size={18} />
                        Nueva venta
                    </button>
                </div>
            </div>

            {/* MOBILE TOOLBAR */}
            <div className="sm:hidden mb-3 space-y-2">
                {/* Search */}
                <label className="relative flex h-10 w-full">
                    <span className="absolute inset-y-0 left-3 flex items-center text-tg-muted pointer-events-none">
                        <MaterialIcon name="search" size={18} />
                    </span>
                    <input
                        type="search"
                        placeholder="Buscar venta por cliente..."
                        className="h-10 w-full rounded-md border border-tg bg-tg-card text-tg-card pl-9 pr-3 focus:outline-none"
                        value={filters.q ?? ""}
                        onChange={(e) => {
                            handleSearch(e.target.value);
                            setPage(1);
                        }}
                    />
                </label>

                {/* TOTAL MOBILE */}
                <span className="inline-flex items-center h-8 px-3 rounded-full border border-tg bg-[color-mix(in_srgb,var(--panel-bg)_92%,transparent)] text-[13px] w-full justify-between">
                    <span className="opacity-70">Total ventas</span>
                    <span className="font-semibold text-tg">{money.format(totalFiltrado)}</span>
                </span>

                {/* Estado + Banco */}
                <div className="grid grid-cols-2 gap-2">
                    <Dropdown
                        aria-label="Estado de venta"
                        value={filters.estado ?? ""}
                        onChange={(e) => {
                            handleEstado(e.target.value);
                            setPage(1);
                        }}
                        className="h-10 w-full rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted focus:outline-none"
                    >
                        <DropdownOption value="">Estado</DropdownOption>
                        {estadoOptions.map((nombre) => (
                            <DropdownOption key={nombre} value={nombre}>
                                {nombre}
                            </DropdownOption>
                        ))}
                    </Dropdown>

                    <Dropdown aria-label="Banco"
                        value={filters.banco ?? ""}
                        onChange={(e) => {
                            handleBanco(e.target.value);
                            setPage(1);
                        }}
                        className="h-10 w-full rounded-md border border-tg bg-tg-card px-3 text-sm text-tg-muted focus:outline-none"
                    >
                        <DropdownOption value="">{filters.banco ? "Banco" : "Método pago"}</DropdownOption>
                        {bancos.map((nombre) => (
                            <DropdownOption key={nombre} value={nombre}>
                                {nombre}
                            </DropdownOption>
                        ))}
                    </Dropdown>
                </div>

                {/* Fecha + Limpiar */}
                <div className="grid grid-cols-[1fr_auto] gap-2">
                    <DateRangePicker
                        className={DPR_MOBILE}
                        value={range}
                        onChange={(r) => {
                            handleRange(r);
                            setPage(1);
                        }}
                    />

                    <button
                        onClick={() => {
                            clearFilters();
                            setPage(1);
                        }}
                        className="h-10 rounded-md px-4 text-[14px] font-semibold border border-tg bg-[var(--panel-bg)]"
                    >
                        Limpiar
                    </button>
                </div>

                <button
                    onClick={() => router.push("/comercial/ventas/crear")}
                    className="h-10 w-full rounded-md px-4 text-sm font-extrabold shadow-sm inline-flex items-center justify-center gap-2"
                    style={{ background: "var(--tg-primary)", color: "#fff" }}
                >
                    <MaterialIcon name="add_circle" size={18} />
                    Nueva venta
                </button>
            </div>

            {/* LISTA */}
            <div className="mobile-list-frame rounded-xl border flex-1 min-h-0 flex flex-col overflow-hidden mb-1" style={{ background: FRAME_BG, borderColor: BORDER }}>
                <div className="px-3 pt-3">
                    <HeaderRow />
                </div>

                <div className="mobile-list-items flex-1 min-h-0 overflow-auto px-3 pb-1 space-y-4 sm:space-y-3.5">
                    {loading ? (
                        Array.from({ length: 8 }).map((_, i) => (
                            <div key={`sk-${i}`} className="h-[60px] rounded-xl border bg-black/10 animate-pulse" />
                        ))
                    ) : loadError ? (
                        <div role="alert" className="py-6 text-center text-sm text-tg-muted">
                            <p>No se pudieron cargar las ventas.</p>
                            <button type="button" onClick={() => void reload()} className="mt-2 rounded-md border border-tg px-3 py-2">
                                Reintentar
                            </button>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="h-full grid place-items-center text-tg-muted text-sm">Sin registros</div>
                    ) : (
                        items.map((r) => (
                            <SaleRow
                                key={r.id}
                                v={r}
                                onView={(row) => {
                                    setVentaSel(row);
                                    setOpenView(true);
                                }}
                                onPay={(row) => {
                                    setVentaPay(row);
                                    setOpenPay(true);
                                }}
                                onPreview={(id) => {
                                    setPreviewVentaId(id);
                                    setOpenPreview(true);
                                }}
                                onDelete={(row) => {
                                    setVentaDel(row);
                                    setOpenDelete(true);
                                }}
                            />
                        ))
                    )}
                </div>

                {/* PAGINACIÓN */}
                <div className="list-pagination shrink-0 px-3 pt-1 pb-2 flex flex-wrap gap-3 items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-sm">Líneas por página</span>
                        <Dropdown aria-label="Líneas por página"
                            value={pageSize}
                            disabled
                            className="h-9 rounded-md border border-tg bg-[var(--panel-bg)] px-2 text-sm text-tg-muted focus:outline-none"
                        >
                            <DropdownOption value={pageSize}>{pageSize}</DropdownOption>
                        </Dropdown>
                    </div>

                    <MobilePagination page={page} totalPages={totalPages} onPageChange={handlePageChange} />
                    <div className="w-full text-center text-sm text-tg-muted sm:hidden">{fromRow} - {toRow} de {total ?? 0}</div>
                    <nav className="hidden sm:flex items-center gap-1">
                        <button
                            disabled={page <= 1}
                            onClick={() => handlePageChange(1)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40"
                        >
                            <MaterialIcon name="first_page" size={16} />
                        </button>

                        <button
                            disabled={page <= 1}
                            onClick={() => handlePageChange(page - 1)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40"
                        >
                            <MaterialIcon name="chevron_left" size={16} />
                        </button>

                        {Array.from({ length: end - start + 1 }, (_, i) => start + i).map((p) => {
                            const active = p === page;
                            return (
                                <button
                                    key={p}
                                    onClick={() => handlePageChange(p)}
                                    className={`h-9 min-w-9 px-3 rounded border font-semibold ${active
                                        ? "bg-tg-primary text-white border-transparent"
                                        : "bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] text-white/90 border-white/10"
                                        }`}
                                >
                                    {p}
                                </button>
                            );
                        })}

                        <button
                            disabled={page >= totalPages}
                            onClick={() => handlePageChange(page + 1)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40"
                        >
                            <MaterialIcon name="chevron_right" size={16} />
                        </button>

                        <button
                            disabled={page >= totalPages}
                            onClick={() => handlePageChange(totalPages)}
                            className="tap-target h-9 w-9 grid place-items-center rounded bg-[color-mix(in_srgb,var(--tg-bg)_70%,#000)] border border-white/10 disabled:opacity-40"
                        >
                            <MaterialIcon name="last_page" size={16} />
                        </button>

                        <div className="h-9 min-w-[120px] grid place-items-center text-sm font-medium">
                            {fromRow} - {toRow} de {total ?? 0}
                        </div>
                    </nav>
                </div>
            </div>

            {/* MODALS */}
            {openView && <VentaView open={openView} onClose={() => setOpenView(false)} venta={ventaSel} />}

            {openPay && (
                <PagoVentaModal
                    open={openPay}
                    onClose={() => setOpenPay(false)}
                    venta={ventaPay}
                    onPaid={async () => ventaPay?.id && (await handlePaid(ventaPay.id))}
                />
            )}

            {openPreview && (
                <FacturaPreviewModal
                    open={openPreview}
                    onClose={() => setOpenPreview(false)}
                    ventaId={previewVentaId}
                />
            )}

            {openDelete && (
                <ModalOverlay open onClose={() => setOpenDelete(false)} locked={deleting}>
                    <div className="w-full max-w-[420px] rounded-lg border bg-[var(--panel-bg)] shadow-xl" style={{ borderColor: BORDER }}>
                        <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: BORDER }}>
                            <MaterialIcon name="warning" size={18} />
                            <h3 className="text-base font-semibold">Confirmar eliminación</h3>
                        </div>

                        <div className="px-4 py-4 text-sm">
                            ¿Seguro que deseas eliminar la venta #{ventaDel?.id}? Esta acción no se puede deshacer.
                        </div>

                        <div className="px-4 py-3 border-t flex justify-end gap-2" style={{ borderColor: BORDER }}>
                            <button
                                onClick={() => setOpenDelete(false)}
                                className="h-9 rounded-md px-3 text-sm hover:bg-black/10"
                                disabled={deleting}
                            >
                                Cancelar
                            </button>

                            <button
                                onClick={async () => {
                                    if (!ventaDel) return;
                                    try {
                                        await deleteVenta(ventaDel.id);
                                        setOpenDelete(false);
                                        success("Venta eliminada");
                                    } catch (e: any) {
                                        error(apiErrorMessage(e) ?? "Error eliminando venta");
                                    }
                                }}
                                className="h-9 rounded-md px-3 text-sm font-medium text-white disabled:opacity-60"
                                style={{ background: "#7a1010" }}
                                disabled={deleting}
                            >
                                {deleting ? "Eliminando..." : "Eliminar"}
                            </button>
                        </div>
                    </div>
                </ModalOverlay>
            )}
        </div>
    );
}
