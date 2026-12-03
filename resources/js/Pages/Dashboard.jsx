import { useState } from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DangerButton from '@/Components/DangerButton';
import PrimaryButton from '@/Components/PrimaryButton';
import QuickActionModal from '@/Components/QuickActionModal';
import StockCards, { LOW_STOCK_THRESHOLD, PRODUCTS } from '@/Components/StockCards';

export default function Dashboard({ auth, errors, stok = {}, supabaseError = null }) {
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
