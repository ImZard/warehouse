import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import TextInput from '@/Components/TextInput';
import { PRODUCTS } from '@/Components/StockCards';

export default function QuickActionModal({
    show,
    initialMode = 'in',
    initialProduct = 'gas',
    stok = {},
    onClose,
}) {
    const { data, setData, post, processing, errors, clearErrors } = useForm({
        type: initialMode,
        product: initialProduct,
        quantity: '1',
        notes: '',
    });

    useEffect(() => {
        if (show) {
            clearErrors();
            setData({
                type: initialMode,
                product: initialProduct,
                quantity: '1',
                notes: '',
            });
        }
    }, [show, initialMode, initialProduct]);

    const currentProduct = PRODUCTS.find((p) => p.key === data.product) ?? PRODUCTS[0];
    const currentStock = Number(stok[data.product] ?? 0);
    const qtyNumber = Math.max(0, parseInt(data.quantity || '0', 10) || 0);
    const projectedStock = data.type === 'in' ? currentStock + qtyNumber : currentStock - qtyNumber;
    const isInsufficient = data.type === 'out' && qtyNumber > currentStock;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (qtyNumber <= 0 || isInsufficient || processing) {
            return;
        }

        post(route('stok.mutate'), {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Modal show={show} maxWidth="md" onClose={onClose}>
            <form onSubmit={handleSubmit} className="p-6">
                <h2 className="text-lg font-semibold text-gray-900">
                    {data.type === 'in' ? 'Barang Masuk (Restock)' : 'Barang Keluar (Penjualan)'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                    Pilih jenis barang dan masukkan jumlah unit transaksi.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-gray-100 p-1">
                    <button
                        type="button"
                        onClick={() => setData('type', 'in')}
                        className={`rounded-md py-2 text-sm font-medium transition ${
                            data.type === 'in'
                                ? 'bg-white text-emerald-700 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Barang Masuk
                    </button>
                    <button
                        type="button"
                        onClick={() => setData('type', 'out')}
                        className={`rounded-md py-2 text-sm font-medium transition ${
                            data.type === 'out'
                                ? 'bg-white text-rose-700 shadow-sm'
                                : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Barang Keluar
                    </button>
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="productKey" value="Produk" />
                    <select
                        id="productKey"
                        value={data.product}
                        onChange={(e) => setData('product', e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    >
                        {PRODUCTS.map((product) => (
                            <option key={product.key} value={product.key}>
                                {product.label} (Stok: {Number(stok[product.key] ?? 0)} {product.unit})
                            </option>
                        ))}
                    </select>
                    <InputError message={errors.product} className="mt-1" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="quantity" value={`Jumlah (${currentProduct.unit})`} />
                    <TextInput
                        id="quantity"
                        type="number"
                        min="1"
                        value={data.quantity}
                        onChange={(e) => setData('quantity', e.target.value)}
                        className="mt-1 block w-full"
                        required
                    />
                    <InputError message={errors.quantity} className="mt-1" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="notes" value="Catatan (Opsional)" />
                    <TextInput
                        id="notes"
                        type="text"
                        placeholder="Contoh: Kulakan agen / Pembeli warung"
                        value={data.notes}
                        onChange={(e) => setData('notes', e.target.value)}
                        className="mt-1 block w-full"
                    />
                    <InputError message={errors.notes} className="mt-1" />
                </div>

                <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm">
                    <div className="flex justify-between text-gray-600">
                        <span>Stok Saat Ini</span>
                        <span className="font-medium text-gray-900">
                            {currentStock} {currentProduct.unit}
                        </span>
                    </div>
                    <div className="mt-1 flex justify-between">
                        <span className="text-gray-600">Perkiraan Stok Akhir</span>
                        <span className={`font-semibold ${isInsufficient ? 'text-red-600' : 'text-gray-900'}`}>
                            {projectedStock} {currentProduct.unit}
                        </span>
                    </div>
                    {isInsufficient && (
                        <p className="mt-2 text-xs font-medium text-red-600">
                            Stok tidak mencukupi untuk pengeluaran sejumlah {qtyNumber} {currentProduct.unit}.
                        </p>
                    )}
                </div>

                <InputError message={errors.supabase} className="mt-3" />

                <div className="mt-6 flex justify-end gap-3">
                    <SecondaryButton type="button" onClick={onClose} disabled={processing}>
                        Batal
                    </SecondaryButton>
                    {data.type === 'in' ? (
                        <PrimaryButton disabled={processing || qtyNumber <= 0}>
                            {processing ? 'Menyimpan...' : 'Simpan Masuk'}
                        </PrimaryButton>
                    ) : (
                        <DangerButton disabled={processing || qtyNumber <= 0 || isInsufficient}>
                            {processing ? 'Menyimpan...' : 'Simpan Keluar'}
                        </DangerButton>
                    )}
                </div>
            </form>
        </Modal>
    );
}
