import { useState } from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DangerButton from '@/Components/DangerButton';
import PrimaryButton from '@/Components/PrimaryButton';
import QuickActionModal from '@/Components/QuickActionModal';
import StockCards, { LOW_STOCK_THRESHOLD, PRODUCTS } from '@/Components/StockCards';

const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map((p) => [p.key, p]));

export default function Dashboard({
    auth,
    errors,
    flash = {},
    stok = {},
    movements = [],
    supabaseError = null,
}) {
    const [modalState, setModalState] = useState({
        show: false,
        mode: 'in',
        productKey: 'gas',
    });

    const openActionModal = (mode, productKey = 'gas') => {
        setModalState({ show: true, mode, productKey });
    };

    const closeActionModal = () => {
        setModalState((prev) => ({ ...prev, show: false }));
    };

    const totalUnit = PRODUCTS.reduce((sum, p) => sum + Number(stok[p.key] ?? 0), 0);
    const lowStockItems = PRODUCTS.filter((p) => Number(stok[p.key] ?? 0) <= LOW_STOCK_THRESHOLD);

    return (
        <AuthenticatedLayout
            auth={auth}
            errors={errors}
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-xl font-semibold leading-tight text-gray-800">
                            Dashboard Warehouse Stok
                        </h2>
                        <p className="text-sm text-gray-500">
                            Total keseluruhan: <span className="font-semibold text-gray-800">{totalUnit}</span> unit
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <PrimaryButton type="button" onClick={() => openActionModal('in', 'gas')}>
                            + Barang Masuk / Restock
                        </PrimaryButton>
                        <DangerButton type="button" onClick={() => openActionModal('out', 'gas')}>
                            - Barang Keluar / Penjualan
                        </DangerButton>
                    </div>
                </div>
            }
        >
            <Head title="Dashboard Warehouse" />

            <div className="py-8">
                <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
                    {flash?.status && (
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                            {flash.status}
                        </div>
                    )}

                    {supabaseError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {supabaseError}
                        </div>
                    )}

                    {lowStockItems.length > 0 && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                            <span className="font-semibold">Peringatan Stok Menipis: </span>
                            {lowStockItems.map((item) => `${item.label} (${Number(stok[item.key] ?? 0)})`).join(', ')}
                            {' '}— batas minimum {LOW_STOCK_THRESHOLD} unit.
                        </div>
                    )}

                    <StockCards stok={stok} onQuickAction={openActionModal} />

                    <div className="overflow-hidden rounded-xl bg-white shadow-sm">
                        <div className="border-b border-gray-100 px-6 py-4">
                            <h3 className="text-base font-semibold text-gray-900">Riwayat Mutasi Terakhir</h3>
                        </div>
                        {movements.length === 0 ? (
                            <p className="px-6 py-8 text-center text-sm text-gray-500">
                                Belum ada catatan transaksi masuk atau keluar.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200 text-sm">
                                    <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                        <tr>
                                            <th className="px-6 py-3">Waktu</th>
                                            <th className="px-6 py-3">Produk</th>
                                            <th className="px-6 py-3">Tipe</th>
                                            <th className="px-6 py-3">Jumlah</th>
                                            <th className="px-6 py-3">Stok</th>
                                            <th className="px-6 py-3">Catatan</th>
                                            <th className="px-6 py-3">Petugas</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 bg-white">
                                        {movements.map((item) => {
                                            const meta = PRODUCT_MAP[item.product] ?? { label: item.product, unit: '' };
                                            const isInbound = item.type === 'in';
                                            return (
                                                <tr key={item.id}>
                                                    <td className="whitespace-nowrap px-6 py-3 text-gray-500">
                                                        {new Date(item.created_at).toLocaleString('id-ID', {
                                                            dateStyle: 'short',
                                                            timeStyle: 'short',
                                                        })}
                                                    </td>
                                                    <td className="whitespace-nowrap px-6 py-3 font-medium text-gray-900">
                                                        {meta.label}
                                                    </td>
                                                    <td className="whitespace-nowrap px-6 py-3">
                                                        <span
                                                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                                isInbound
                                                                    ? 'bg-emerald-100 text-emerald-700'
                                                                    : 'bg-rose-100 text-rose-700'
                                                            }`}
                                                        >
                                                            {isInbound ? 'Masuk' : 'Keluar'}
                                                        </span>
                                                    </td>
                                                    <td className="whitespace-nowrap px-6 py-3 font-semibold text-gray-900">
                                                        {isInbound ? '+' : '-'}{item.quantity} {meta.unit}
                                                    </td>
                                                    <td className="whitespace-nowrap px-6 py-3 text-gray-600">
                                                        {item.stock_before} &rarr; {item.stock_after}
                                                    </td>
                                                    <td className="px-6 py-3 text-gray-600">
                                                        {item.notes || '-'}
                                                    </td>
                                                    <td className="whitespace-nowrap px-6 py-3 text-gray-500">
                                                        {item.user?.name || '-'}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <QuickActionModal
                show={modalState.show}
                initialMode={modalState.mode}
                initialProduct={modalState.productKey}
                stok={stok}
                onClose={closeActionModal}
            />
        </AuthenticatedLayout>
    );
}
