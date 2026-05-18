import { DollarSign, Tag } from 'lucide-react';

const VisualizadorFacturas = ({ resultado }) => {
  return (
    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden flex-1">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <h3 className="font-bold text-slate-800 flex items-center">
          <Tag className="w-4 h-4 mr-2 text-blue-500" />
          Resumen Calculado
        </h3>
      </div>
      <table className="w-full text-sm text-left">
        <thead className="bg-white text-slate-600 border-b border-slate-100">
          <tr>
            <th className="py-3 px-4 font-semibold">Producto</th>
            <th className="py-3 px-4 font-semibold text-center">Cant.</th>
            <th className="py-3 px-4 font-semibold text-right">Precio U.</th>
            <th className="py-3 px-4 font-semibold text-right">Subtotal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {resultado.productosDetectados.map((prod, idx) => (
            <tr key={idx} className="hover:bg-slate-50 transition-colors">
              <td className="py-3 px-4 font-medium text-slate-800">{prod.nombre}</td>
              <td className="py-3 px-4 text-center">
                <span className="inline-block bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs font-bold">{prod.cantidad}</span>
              </td>
              <td className="py-3 px-4 text-right text-slate-600">${Math.round(prod.precioUnitario).toLocaleString('es-CO')}</td>
              <td className="py-3 px-4 text-right font-semibold text-slate-800">${Math.round(prod.subtotal).toLocaleString('es-CO')}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-blue-50 border-t border-slate-200">
          <tr>
            <td colSpan="3" className="py-4 px-4 text-right font-bold text-slate-700">TOTAL CALCULADO:</td>
            <td className="py-4 px-4 text-right font-black text-blue-700 text-lg flex items-center justify-end">
              <DollarSign className="w-5 h-5" />{Math.round(resultado.totalCalculado).toLocaleString('es-CO')}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default VisualizadorFacturas;
