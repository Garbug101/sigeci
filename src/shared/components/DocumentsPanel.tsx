// ============================================================
// SIGECI – DocumentsPanel
// Gestión de documentos con carpetas
// Botones siempre visibles en mobile, hover en desktop
// ============================================================
import { useState, useEffect, useCallback } from 'react';
import { documentsService } from '../../services/documentsService';

interface Folder {
  id: number;
  name: string;
  entity_type: string;
  entity_id: number;
  parent_id: number | null;
  active: boolean;
  created_at: string;
}

interface Document {
  id: number;
  document_type: string;
  original_name: string;
  file_name: string;
  file_path: string;
  file_size: number | null;
  mime_type: string | null;
  preview_path: string | null;
  preview_ready: boolean;
  notes: string | null;
  folder_id: number | null;
  uploaded_at: string;
}

interface Props {
  entityType: 'employee' | 'person';
  entityId: number;
  canEdit?: boolean;
}

const DOC_TYPES = [
  { value: 'dni',        label: 'DNI' },
  { value: 'cv',         label: 'Currículum Vitae' },
  { value: 'titulo',     label: 'Título / Certificado' },
  { value: 'contrato',   label: 'Contrato' },
  { value: 'medico',     label: 'Certificado Médico' },
  { value: 'cud',        label: 'CUD' },
  { value: 'obra_social',label: 'Obra Social' },
  { value: 'judicial',   label: 'Documento Judicial' },
  { value: 'otro',       label: 'Otro' },
];

function formatSize(bytes: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day   = String(d.getUTCDate()).padStart(2, '0');
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const year  = d.getUTCFullYear();
    return `${day}/${month}/${year}`;
  } catch { return dateStr; }
}

function FileIcon({ mime }: { mime: string | null }) {
  if (mime?.startsWith('image/')) return (
    <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
    </svg>
  );
  if (mime === 'application/pdf') return (
    <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>
    </svg>
  );
  if (mime?.includes('word')) return (
    <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
    </svg>
  );
  if (mime?.includes('excel') || mime?.includes('spreadsheet')) return (
    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18M10 3v18M6 3h12a3 3 0 013 3v12a3 3 0 01-3 3H6a3 3 0 01-3-3V6a3 3 0 013-3z"/>
    </svg>
  );
  return (
    <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>
    </svg>
  );
}

export default function DocumentsPanel({ entityType, entityId, canEdit = true }: Props) {
  const [folders,       setFolders]       = useState<Folder[]>([]);
  const [documents,     setDocuments]     = useState<Document[]>([]);
  const [currentFolder, setCurrentFolder] = useState<Folder | null>(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');

  const [showNewFolder,  setShowNewFolder]  = useState(false);
  const [newFolderName,  setNewFolderName]  = useState('');
  const [renamingFolder, setRenamingFolder] = useState<Folder | null>(null);
  const [renamingName,   setRenamingName]   = useState('');
  const [showUpload,     setShowUpload]     = useState(false);
  const [uploadFile,     setUploadFile]     = useState<File | null>(null);
  const [uploadType,     setUploadType]     = useState('otro');
  const [uploadNotes,    setUploadNotes]    = useState('');
  const [uploading,      setUploading]      = useState(false);
  const [previewDoc,     setPreviewDoc]     = useState<Document | null>(null);

  const load = useCallback(async () => {
    // ✅ CORRECCIÓN BUG 7 — validar entityId antes de cargar
    if (!entityId || entityId <= 0) {
      setError('No se puede cargar documentos: ID no válido.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [foldersData, docsData] = await Promise.all([
        documentsService.getFolders(entityType, entityId),
        documentsService.getDocuments(entityType, entityId, currentFolder?.id ?? null),
      ]);
      setFolders(Array.isArray(foldersData) ? foldersData : []);
      setDocuments(Array.isArray(docsData)  ? docsData  : []);
    } catch (e: any) {
      setError(e.message || 'Error cargando documentos');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId, currentFolder]);

  useEffect(() => { load(); }, [load]);

  const visibleFolders = folders.filter(f =>
    currentFolder ? f.parent_id === currentFolder.id : f.parent_id === null
  );

  async function handleCreateFolder() {
    if (!newFolderName.trim()) return;
    try {
      await documentsService.createFolder(entityType, entityId, newFolderName.trim());
      setNewFolderName('');
      setShowNewFolder(false);
      load();
    } catch (e: any) { alert(e.message); }
  }

  async function handleRenameFolder() {
    if (!renamingFolder || !renamingName.trim()) return;
    try {
      await documentsService.renameFolder(renamingFolder.id, renamingName.trim());
      setRenamingFolder(null);
      load();
    } catch (e: any) { alert(e.message); }
  }

  async function handleDeleteFolder(folder: Folder) {
    if (!confirm(`¿Eliminar la carpeta "${folder.name}"? Debe estar vacía.`)) return;
    try {
      await documentsService.deleteFolder(folder.id);
      if (currentFolder?.id === folder.id) setCurrentFolder(null);
      load();
    } catch (e: any) { alert(e.message); }
  }

  async function handleUpload() {
    if (!uploadFile) return;
    setUploading(true);
    try {
      await documentsService.uploadDocument(
        entityType, entityId, uploadFile,
        uploadType, uploadNotes,
        currentFolder?.id ?? null
      );
      setShowUpload(false);
      setUploadFile(null);
      setUploadType('otro');
      setUploadNotes('');
      load();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteDoc(doc: Document) {
    if (!confirm(`¿Eliminar "${doc.original_name}"?`)) return;
    try {
      await documentsService.deleteDocument(doc.id);
      load();
    } catch (e: any) { alert(e.message); }
  }

  function getPreviewUrl(doc: Document): string {
    if (doc.mime_type?.startsWith('image/'))   return documentsService.resolveDocUrl(doc.file_path);
    if (doc.mime_type === 'application/pdf')   return documentsService.resolveDocUrl(doc.file_path);
    if (doc.preview_ready && doc.preview_path) return documentsService.resolvePreviewUrl(doc.preview_path);
    return '';
  }

  function canPreview(doc: Document): boolean {
    return !!(
      doc.mime_type?.startsWith('image/') ||
      doc.mime_type === 'application/pdf' ||
      doc.preview_ready
    );
  }

  if (loading) return (
    <div className="flex items-center justify-center py-12 text-slate-500">
      <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
      </svg>
      Cargando documentos...
    </div>
  );

  if (error) return (
    <div className="p-4 bg-red-50 border border-red-200 rounded text-red-700 text-sm flex items-center justify-between">
      <span><strong>Error:</strong> {error}</span>
      <button onClick={load} className="ml-3 underline text-red-600 hover:text-red-800">
        Reintentar
      </button>
    </div>
  );

  return (
    <div className="space-y-4">

      {/* Breadcrumb + acciones */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1 text-sm text-slate-600">
          <button
            onClick={() => setCurrentFolder(null)}
            className="hover:text-slate-900 font-medium"
          >
            Documentos
          </button>
          {currentFolder && (
            <>
              <span className="text-slate-400">/</span>
              <span className="text-slate-900 font-medium">{currentFolder.name}</span>
            </>
          )}
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowNewFolder(true)}
              className="flex items-center gap-1 px-3 py-1.5 text-xs border border-slate-300 rounded hover:bg-slate-50 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/>
              </svg>
              Nueva carpeta
            </button>
            <button
              onClick={() => setShowUpload(true)}
              className="flex items-center gap-1 px-3 py-1.5 text-xs bg-slate-800 text-white rounded hover:bg-slate-700 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
              </svg>
              Subir archivo
            </button>
          </div>
        )}
      </div>

      {/* Input nueva carpeta */}
      {showNewFolder && (
        <div className="border border-slate-200 rounded p-3 bg-slate-50 flex gap-2">
          <input
            autoFocus
            type="text"
            value={newFolderName}
            onChange={e => setNewFolderName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter')  handleCreateFolder();
              if (e.key === 'Escape') setShowNewFolder(false);
            }}
            placeholder="Nombre de la carpeta"
            className="flex-1 border border-slate-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400"
          />
          <button
            onClick={handleCreateFolder}
            className="px-3 py-1.5 bg-slate-800 text-white text-sm rounded hover:bg-slate-700"
          >
            Crear
          </button>
          <button
            onClick={() => setShowNewFolder(false)}
            className="px-3 py-1.5 border border-slate-300 text-sm rounded hover:bg-slate-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Carpetas */}
      {visibleFolders.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Carpetas</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {visibleFolders.map(folder => (
              <div
                key={folder.id}
                className="group border border-slate-200 rounded hover:border-slate-400 hover:bg-slate-50 transition-colors"
              >
                {renamingFolder?.id === folder.id ? (
                  <div className="flex gap-1 p-2">
                    <input
                      autoFocus
                      type="text"
                      value={renamingName}
                      onChange={e => setRenamingName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter')  handleRenameFolder();
                        if (e.key === 'Escape') setRenamingFolder(null);
                      }}
                      className="flex-1 border border-slate-300 rounded px-2 py-0.5 text-sm focus:outline-none"
                    />
                    <button onClick={handleRenameFolder} className="text-xs px-2 bg-slate-800 text-white rounded">OK</button>
                    <button onClick={() => setRenamingFolder(null)} className="text-xs px-2 border border-slate-300 rounded">✕</button>
                  </div>
                ) : (
                  <div className="flex items-center p-3">
                    <button
                      onClick={() => setCurrentFolder(folder)}
                      className="flex items-center gap-2 flex-1 text-left min-w-0"
                    >
                      <svg className="w-5 h-5 text-amber-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M10 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V8a2 2 0 00-2-2h-8l-2-2z"/>
                      </svg>
                      <span className="text-sm font-medium text-slate-700 truncate">{folder.name}</span>
                    </button>
                    {canEdit && (
                      <>
                        {/* Mobile — siempre visible */}
                        <div className="flex gap-1 md:hidden">
                          <button
                            onClick={() => { setRenamingFolder(folder); setRenamingName(folder.name); }}
                            className="p-2 text-slate-500 hover:text-slate-800 active:bg-slate-100 rounded"
                            title="Renombrar"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteFolder(folder)}
                            className="p-2 text-slate-500 hover:text-red-600 active:bg-red-50 rounded"
                            title="Eliminar"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                          </button>
                        </div>
                        {/* Desktop — solo en hover */}
                        <div className="hidden md:flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => { setRenamingFolder(folder); setRenamingName(folder.name); }}
                            className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                            title="Renombrar"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteFolder(folder)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                            title="Eliminar"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Documentos */}
      {documents.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Archivos</p>
          <div className="space-y-2">
            {documents.map(doc => (
              <div
                key={doc.id}
                className="group border border-slate-200 rounded hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3 p-3">
                  <div className="flex-shrink-0">
                    <FileIcon mime={doc.mime_type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{doc.original_name}</p>
                    <p className="text-xs text-slate-400">
                      {DOC_TYPES.find(t => t.value === doc.document_type)?.label || doc.document_type}
                      {doc.file_size ? ` · ${formatSize(doc.file_size)}` : ''}
                      {' · '}{formatDate(doc.uploaded_at)}
                    </p>
                    {doc.notes && (
                      <p className="text-xs text-slate-500 italic truncate">{doc.notes}</p>
                    )}
                  </div>
                  {/* Botones Desktop */}
                  <div className="hidden md:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    {canPreview(doc) && (
                      <button
                        onClick={() => setPreviewDoc(doc)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                        title="Previsualizar"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                        </svg>
                      </button>
                    )}
                    <a
                      href={documentsService.resolveDocUrl(doc.file_path)}
                      download={doc.original_name}
                      className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                      title="Descargar"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                      </svg>
                    </a>
                    {canEdit && (
                      <button
                        onClick={() => handleDeleteDoc(doc)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                        title="Eliminar"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {/* Botones Mobile — siempre visibles */}
                <div className="flex md:hidden items-center gap-3 px-3 pb-3 border-t border-slate-100 pt-2">
                  {canPreview(doc) && (
                    <button
                      onClick={() => setPreviewDoc(doc)}
                      className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 px-3 py-1.5 rounded-full transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                      </svg>
                      Ver
                    </button>
                  )}
                  <a
                    href={documentsService.resolveDocUrl(doc.file_path)}
                    download={doc.original_name}
                    className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 px-3 py-1.5 rounded-full transition-colors"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                    </svg>
                    Descargar
                  </a>
                  {canEdit && (
                    <button
                      onClick={() => handleDeleteDoc(doc)}
                      className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 hover:bg-red-100 active:bg-red-200 px-3 py-1.5 rounded-full transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                      </svg>
                      Eliminar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sin contenido */}
      {visibleFolders.length === 0 && documents.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
          </svg>
          <p className="text-sm">
            {currentFolder ? `La carpeta "${currentFolder.name}" está vacía` : 'No hay documentos ni carpetas'}
          </p>
          {canEdit && (
            <p className="text-xs mt-1">Usá los botones de arriba para crear carpetas o subir archivos</p>
          )}
        </div>
      )}

      {/* Modal subir archivo */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-lg shadow-xl w-full sm:max-w-md">
            <div className="p-4 border-b border-slate-200">
              <h3 className="font-semibold text-slate-800">
                Subir archivo{currentFolder ? ` en "${currentFolder.name}"` : ''}
              </h3>
            </div>
            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Archivo</label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx"
                  onChange={e => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded file:border-0 file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                />
                <p className="text-xs text-slate-400 mt-1">Imágenes, PDF, Word, Excel — máx. 20 MB</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tipo de documento</label>
                <select
                  value={uploadType}
                  onChange={e => setUploadType(e.target.value)}
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400"
                >
                  {DOC_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Notas (opcional)</label>
                <input
                  type="text"
                  value={uploadNotes}
                  onChange={e => setUploadNotes(e.target.value)}
                  placeholder="Descripción del documento..."
                  className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400"
                />
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => { setShowUpload(false); setUploadFile(null); }}
                className="px-4 py-2 text-sm border border-slate-300 rounded hover:bg-slate-50"
                disabled={uploading}
              >
                Cancelar
              </button>
              <button
                onClick={handleUpload}
                disabled={!uploadFile || uploading}
                className="px-4 py-2 text-sm bg-slate-800 text-white rounded hover:bg-slate-700 disabled:opacity-50"
              >
                {uploading ? 'Subiendo...' : 'Subir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal preview */}
      {previewDoc && (
        <div
          className="fixed inset-0 bg-black/80 flex items-end sm:items-center justify-center z-50"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white rounded-t-2xl sm:rounded-lg shadow-xl w-full sm:max-w-4xl flex flex-col"
            style={{ height: '92dvh' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-slate-200 flex-shrink-0">
              <span className="text-sm font-medium text-slate-700 truncate pr-4">
                {previewDoc.original_name}
              </span>
              <div className="flex gap-2 flex-shrink-0">
                <a
                  href={documentsService.resolveDocUrl(previewDoc.file_path)}
                  download={previewDoc.original_name}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded hover:bg-slate-50"
                >
                  Descargar
                </a>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="px-3 py-1.5 text-xs bg-slate-800 text-white rounded hover:bg-slate-700"
                >
                  Cerrar
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto min-h-0">
              {previewDoc.mime_type?.startsWith('image/') ? (
                <div className="flex items-center justify-center h-full p-4">
                  <img
                    src={documentsService.resolveDocUrl(previewDoc.file_path)}
                    alt={previewDoc.original_name}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              ) : (
                <object
                  data={getPreviewUrl(previewDoc)}
                  type="application/pdf"
                  className="w-full h-full"
                  style={{ minHeight: '80dvh' }}
                >
                  <div className="flex flex-col items-center justify-center h-48 text-slate-500 text-sm gap-3">
                    <p>No se puede previsualizar este archivo.</p>
                    <a
                      href={documentsService.resolveDocUrl(previewDoc.file_path)}
                      download={previewDoc.original_name}
                      className="px-4 py-2 bg-slate-800 text-white rounded hover:bg-slate-700"
                    >
                      Descargar archivo
                    </a>
                  </div>
                </object>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}