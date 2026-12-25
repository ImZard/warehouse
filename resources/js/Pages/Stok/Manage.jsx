import { useEffect, useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import QuickActionModal from '@/Components/QuickActionModal';
import SecondaryButton from '@/Components/SecondaryButton';
import StockCards, { getProductMeta } from '@/Components/StockCards';
import TextInput from '@/Components/TextInput';

function EditPriceModal({ product, onClose }) {
    const { data, setData, patch, processing, errors, clearErrors } = useForm({
        product: '',
        priceReal: '',
        priceWarung: '',
    });

    useEffect(() => {
        if (product) {
            clearErrors();
            setData({
                product: product.productName,
                priceReal: String(product.priceReal ?? 0),
                priceWarung: String(product.priceWarung ?? 0),
            });
        }
    }, [product]);

    const meta = getProductMeta(product?.productName ?? '');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!product || processing) {
            return;
        }
        patch(route('stok.price'), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Modal show={Boolean(product)} maxWidth="sm" onClose={onClose}>
            <form onSubmit={handleSubmit} className="p-6">
                <h2 className="text-lg font-semibold text-gray-900">Atur Harga — {meta.label}</h2>
                <p className="mt-1 text-sm text-gray-500">
                    Atur harga jual langsung dan harga distribusi warung per {meta.unit}.
                </p>

                <div className="mt-4">
                    <InputLabel htmlFor="priceRealInput" value="Harga Jual (priceReal) - Rp" />
                    <TextInput
                        id="priceRealInput"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        step="100"
                        value={data.priceReal}
                        onChange={(e) => setData('priceReal', e.target.value)}
                        className="mt-1 block w-full"
                        required
                    />
                    <InputError message={errors.priceReal} className="mt-1" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="priceWarungInput" value="Harga Distribusi Warung (priceWarung) - Rp" />
                    <TextInput
                        id="priceWarungInput"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        step="100"
                        value={data.priceWarung}
                        onChange={(e) => setData('priceWarung', e.target.value)}
                        className="mt-1 block w-full"
                        required
                    />
                    <InputError message={errors.priceWarung || errors.product || errors.supabase} className="mt-1" />
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    <SecondaryButton type="button" onClick={onClose} disabled={processing}>
                        Batal
                    </SecondaryButton>
                    <PrimaryButton disabled={processing}>
                        {processing ? 'Menyimpan...' : 'Simpan Harga'}
                    </PrimaryButton>
                </div>
            </form>
        </Modal>
    );
}

export default function Manage({ auth, errors, flash = {}, products = [], supabaseError = null }) {
    const [modalState, setModalState] = useState({
        show: false,
        mode: 'in',
        productKey: products[0]?.productName ?? '',
    });
    const [editingProduct, setEditingProduct] = useState(null);

    const openActionModal = (mode, productKey = products[0]?.productName ?? '') => {
        setModalState({ show: true, mode, productKey });
    };

    const closeActionModal = () => {
        setModalState((prev) => ({ ...prev, show: false }));
    };

    return (
        <AuthenticatedLayout
            auth={auth}
            errors={errors}
            header={
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-xl font-semibold leading-tight text-gray-800">
                            Set Stok &amp; Harga
                        </h2>
                        <p className="text-sm text-gray-500">
                            Kelola stok masuk, stok keluar, serta harga jual dan harga warung.
                        </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                        <PrimaryButton
                            type="button"
                            disabled={products.length === 0}
                            onClick={() => openActionModal('in')}
                            className="min-h-[44px] justify-center"
                        >
                            + Masuk
                        </PrimaryButton>
                        <DangerButton
                            type="button"
                            disabled={products.length === 0}
                            onClick={() => openActionModal('out')}
                            className="min-h-[44px] justify-center"
                        >
                            - Keluar
                        </DangerButton>
                    </div>
                </div>
            }
        >
            <Head title="Set Stok & Harga" />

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

                    <StockCards
                        products={products}
                        onQuickAction={openActionModal}
                        onEditPrice={setEditingProduct}
                    />
                </div>
            </div>

            <QuickActionModal
                show={modalState.show}
                initialMode={modalState.mode}
                initialProduct={modalState.productKey}
                products={products}
                onClose={closeActionModal}
            />

            <EditPriceModal
                product={editingProduct}
                onClose={() => setEditingProduct(null)}
            />
        </AuthenticatedLayout>
    );
}
