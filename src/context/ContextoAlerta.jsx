import { createContext, useState, useContext, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const ContextoAlerta = createContext();

export const AlertaProvider = ({ children }) => {
  const [alertas, setAlertas] = useState([]);

  const mostrarAlerta = useCallback((mensaje, tipo = 'success', titulo = '') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    
    let tituloDefecto = 'Información';
    if (tipo === 'success') tituloDefecto = 'Éxito';
    if (tipo === 'error') tituloDefecto = 'Error';
    if (tipo === 'warning') tituloDefecto = 'Advertencia';

    const nuevaAlerta = {
      id,
      mensaje,
      tipo,
      titulo: titulo || tituloDefecto,
      duracion: 4000
    };

    setAlertas((prev) => [...prev, nuevaAlerta]);

    // Auto-eliminar la alerta
    setTimeout(() => {
      eliminarAlerta(id);
    }, 4000);
  }, []);

  const eliminarAlerta = useCallback((id) => {
    setAlertas((prev) => prev.filter((alerta) => alerta.id !== id));
  }, []);

  return (
    <ContextoAlerta.Provider value={{ mostrarAlerta }}>
      {children}
      
      {/* Contenedor de Alertas Flotantes */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col space-y-3 max-w-sm w-full pointer-events-none">
        {alertas.map((alerta) => {
          let bgClass = 'bg-white/95 border-slate-200 text-slate-800';
          let iconColor = 'text-blue-500';
          let Icono = Info;

          if (alerta.tipo === 'success') {
            bgClass = 'bg-emerald-50/95 border-emerald-200 text-emerald-900 shadow-emerald-100/50';
            iconColor = 'text-emerald-500';
            Icono = CheckCircle2;
          } else if (alerta.tipo === 'error') {
            bgClass = 'bg-rose-50/95 border-rose-200 text-rose-900 shadow-rose-100/50';
            iconColor = 'text-rose-500';
            Icono = XCircle;
          } else if (alerta.tipo === 'warning') {
            bgClass = 'bg-amber-50/95 border-amber-200 text-amber-900 shadow-amber-100/50';
            iconColor = 'text-amber-500';
            Icono = AlertTriangle;
          }

          return (
            <div
              key={alerta.id}
              className={`p-4 rounded-xl border shadow-xl flex items-start space-x-3 pointer-events-auto transition-all duration-300 transform translate-x-0 backdrop-blur-sm relative overflow-hidden`}
              style={{
                animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
              }}
            >
              <div className={`shrink-0 ${iconColor} mt-0.5`}>
                <Icono className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold leading-5">{alerta.titulo}</p>
                <p className="text-xs mt-0.5 opacity-90 leading-relaxed">{alerta.mensaje}</p>
              </div>
              <button
                onClick={() => eliminarAlerta(alerta.id)}
                className="shrink-0 p-0.5 rounded-full hover:bg-black/5 opacity-60 hover:opacity-100 transition-all text-current"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              {/* Barra de progreso animada */}
              <div 
                className={`absolute bottom-0 left-0 h-1 bg-current opacity-20`}
                style={{
                  animation: `progressBar 4s linear forwards`,
                  width: '100%'
                }}
              />
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(120%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        @keyframes progressBar {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
      `}</style>
    </ContextoAlerta.Provider>
  );
};

export const usarAlerta = () => {
  const context = useContext(ContextoAlerta);
  if (!context) {
    throw new Error('usarAlerta debe ser usado dentro de un AlertaProvider');
  }
  return context;
};
