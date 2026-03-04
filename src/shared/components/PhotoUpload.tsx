// ============================================================
// SIGECI – Componente reutilizable de carga y preview de foto
// Al seleccionar una foto:
//   1. Muestra preview inmediato (base64 local)
//   2. Al guardar el formulario, se sube al backend y se
//      reemplaza el base64 por la URL del servidor
// ============================================================
import { useRef } from 'react';
import { resolvePhotoUrl } from '../../services/uploadService';

interface Props {
  value: string;           // URL del servidor o base64 temporal
  onChange: (base64: string) => void;
  initials?: string;
  size?: 'sm' | 'md' | 'lg';
  editable?: boolean;
}

const sizes = {
  sm:  { container: 'w-12 h-12', text: 'text-sm',  icon: 'w-3 h-3' },
  md:  { container: 'w-20 h-20', text: 'text-lg',  icon: 'w-4 h-4' },
  lg:  { container: 'w-28 h-28', text: 'text-2xl', icon: 'w-5 h-5' },
};

export default function PhotoUpload({
  value,
  onChange,
  initials = '?',
  size = 'md',
  editable = true,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const sz = sizes[size];

  // Resolver la URL para mostrar (base64 o URL del servidor)
  const displayUrl = value ? resolvePhotoUrl(value) : '';

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Solo se permiten archivos de imagen (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('La imagen no puede superar los 5MB.');
      return;
    }

    // Mostrar preview inmediato en base64
    // Al guardar el formulario, uploadService.uploadPhoto() lo sube al servidor
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      onChange(result); // base64 temporal → se sube al guardar
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative inline-block group">
      {/* Foto o iniciales */}
      <div
        className={`${sz.container} rounded-full overflow-hidden bg-gray-100 border-2 border-gray-200 flex items-center justify-center flex-shrink-0`}
      >
        {displayUrl ? (
          <img
            src={displayUrl}
            alt="Foto"
            className="w-full h-full object-cover"
            onError={(e) => {
              // Si la URL falla (foto borrada del servidor), mostrar iniciales
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <span className={`${sz.text} font-semibold text-gray-400 select-none`}>
            {initials}
          </span>
        )}
      </div>

      {/* Overlay de edición */}
      {editable && (
        <>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100"
            title="Cambiar foto"
          >
            <svg className={`${sz.icon} text-white`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>

          {/* Botón quitar foto */}
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow transition-colors"
              title="Quitar foto"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            className="hidden"
          />
        </>
      )}
    </div>
  );
}

// ── Avatar de solo lectura ────────────────────────────────────
interface AvatarProps {
  photoUrl: string;
  initials: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  colorClass?: string;
}

const avatarSizes = {
  xs: { container: 'w-7 h-7',   text: 'text-xs' },
  sm: { container: 'w-9 h-9',   text: 'text-xs' },
  md: { container: 'w-12 h-12', text: 'text-sm' },
  lg: { container: 'w-20 h-20', text: 'text-xl' },
};

export function Avatar({
  photoUrl,
  initials,
  size = 'sm',
  colorClass = 'bg-gray-100 text-gray-500',
}: AvatarProps) {
  const sz         = avatarSizes[size];
  const displayUrl = photoUrl ? resolvePhotoUrl(photoUrl) : '';

  return (
    <div
      className={`${sz.container} rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center ${displayUrl ? '' : colorClass}`}
    >
      {displayUrl ? (
        <img
          src={displayUrl}
          alt={initials}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : (
        <span className={`${sz.text} font-semibold select-none`}>{initials}</span>
      )}
    </div>
  );
}
