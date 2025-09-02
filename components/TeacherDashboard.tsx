

import React, { useState, useRef, useEffect } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase.ts';
import { 
    SparklesIcon, 
    ArrowRightOnRectangleIcon,
    ClipboardDocumentIcon,
    CheckIcon,
    ArrowUpTrayIcon,
    LoadingSpinner,
    TrashIcon
} from './icons.tsx';

interface FileObject {
    id: string;
    name: string;
    created_at: string;
    updated_at: string;
    last_accessed_at: string;
    metadata: Record<string, any>;
}

interface TeacherDashboardProps {
  user: User;
}

const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 5) return "just now";
    if (seconds < 60) return `${seconds} seconds ago`;
    
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;

    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
};


export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ user }) => {
    const [teacherName, setTeacherName] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [uploadSuccess, setUploadSuccess] = useState(false);
    const [fileName, setFileName] = useState<string | null>(null);
    const [files, setFiles] = useState<FileObject[]>([]);
    const [loadingFiles, setLoadingFiles] = useState(true);
    const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const fetchFiles = async () => {
        setLoadingFiles(true);
        const { data, error } = await supabase.storage
            .from('curriculum-materials')
            .list(user.id, {
                limit: 100,
                offset: 0,
                sortBy: { column: 'created_at', order: 'desc' },
            });

        if (error) {
            console.error('Error fetching files:', error);
            setUploadError("Could not load your curriculum files.");
        } else if (data) {
            setFiles(data as any);
        }
        setLoadingFiles(false);
    };

    useEffect(() => {
        const initializeTeacherProfile = async () => {
            const currentTeacherName = user.user_metadata?.full_name || 'Teacher';
            setTeacherName(currentTeacherName);

            // Explicitly check if profile exists, then insert or update.
            // This is more verbose than `upsert` but can avoid specific RLS policy issues.
            const { data, error } = await supabase
                .from('teachers')
                .select('id, name')
                .eq('id', user.id)
                .single();

            if (error && error.code === 'PGRST116') {
                // Profile not found, so create it.
                const { error: insertError } = await supabase
                    .from('teachers')
                    .insert({ id: user.id, name: currentTeacherName });
                
                // Handle a race condition where the profile was created between the select and insert.
                if (insertError && insertError.code !== '23505') {
                    console.error("Error creating teacher profile:", insertError);
                }
            } else if (error) {
                console.error("Error fetching teacher profile:", error);
            } else if (data && data.name !== currentTeacherName) {
                // Profile found, but name has changed. Update it.
                const { error: updateError } = await supabase
                    .from('teachers')
                    .update({ name: currentTeacherName })
                    .eq('id', user.id);
                if (updateError) {
                    console.error("Error updating teacher name:", updateError);
                }
            }
        };

        const runInit = async () => {
            await initializeTeacherProfile();
            await fetchFiles();
        };

        runInit();
    }, [user.id, user.user_metadata?.full_name]);


    const handleLogout = async () => {
        await supabase.auth.signOut();
    };

    const handleFileSelect = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setUploading(true);
        setUploadSuccess(false);
        setUploadError(null);
        setFileName(file.name);

        try {
            const filePath = `${user.id}/${file.name}`;

            const { error } = await supabase.storage
                .from('curriculum-materials')
                .upload(filePath, file, { upsert: true });

            if (error) {
                throw error;
            }

            setUploading(false);
            setUploadSuccess(true);
            await fetchFiles();
            setTimeout(() => {
                setUploadSuccess(false);
                setFileName(null);
            }, 4000);

        } catch (error: any) {
            console.error("Error uploading file:", error);
            setUploading(false);
            setUploadError(`Upload failed: ${error.message}. Please try again.`);
            setFileName(null);
        }
    };
    
    const handleDeleteFile = async (file: FileObject) => {
        if (!window.confirm(`Are you sure you want to delete "${file.name}"? This cannot be undone.`)) {
            return;
        }

        setDeletingFileId(file.id);
        setUploadError(null);

        try {
            const { error } = await supabase.storage
                .from('curriculum-materials')
                .remove([`${user.id}/${file.name}`]);

            if (error) {
                throw error;
            }
            
            setFiles(files.filter(f => f.id !== file.id));

        } catch (error: any) {
            console.error("Error deleting file:", error);
            setUploadError(`Could not delete ${file.name}. Please try again.`);
        } finally {
            setDeletingFileId(null);
        }
    }

    const displayName = teacherName || user.user_metadata?.full_name || 'Teacher';

    return (
        <div className="flex flex-col w-full h-screen sm:h-[90vh] max-w-5xl mx-auto overflow-hidden bg-black/20 backdrop-blur-md sm:rounded-2xl shadow-2xl ring-1 ring-white/20">
            <header className="flex-shrink-0 flex items-center justify-between p-4 border-b border-white/20">
                <div className="flex items-center gap-2">
                    <SparklesIcon className="w-7 h-7 text-yellow-300"/>
                    <h1 className="text-xl md:text-2xl font-bold text-white">Teacher Dashboard</h1>
                </div>
                <button onClick={handleLogout} className="flex items-center gap-2 text-white/80 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10" aria-label="Log Out">
                    <span className="hidden sm:inline">Log Out</span>
                    <ArrowRightOnRectangleIcon className="w-6 h-6" />
                </button>
            </header>
            <main className="flex-grow overflow-y-auto p-4 sm:p-6 lg:p-8">
                <div className="mb-8">
                    <h2 className="text-3xl font-bold text-white">Welcome, {displayName}!</h2>
                    <p className="text-white/80 mt-1">Customize your AI learning assistant here.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Fine-tune AI Card */}
                    <div className="bg-white/10 p-6 rounded-2xl ring-1 ring-white/20 flex flex-col justify-between">
                        <div>
                            <h3 className="text-xl font-bold text-yellow-300 mb-2">Fine-Tune Your AI</h3>
                            <p className="text-white/70 text-sm mb-4">Upload your class resources like PDFs or lesson notes to create a personalized AI mentor for your students.</p>
                        </div>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf,.txt,.md,.docx" />
                        <button 
                            onClick={handleFileSelect}
                            disabled={uploading || uploadSuccess}
                            className="mt-4 border-2 border-dashed border-white/30 rounded-lg p-8 flex flex-col items-center justify-center text-center text-white/50 hover:border-yellow-300 hover:text-white transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {uploading ? (
                                <>
                                    <LoadingSpinner className="w-10 h-10 mb-2"/>
                                    <p className="font-semibold">Uploading {fileName}...</p>
                                </>
                            ) : uploadSuccess ? (
                                <>
                                    <CheckIcon className="w-10 h-10 mb-2 text-green-400" />
                                    <p className="font-semibold text-green-400">{fileName} uploaded!</p>
                                    <p className="text-xs">The AI is now training.</p>
                                </>
                            ) : (
                                <>
                                    <ArrowUpTrayIcon className="w-10 h-10 mb-2" />
                                    <p className="font-semibold">Click to upload resources</p>
                                    <p className="text-xs">PDF, TXT, DOCX</p>
                                </>
                            )}
                        </button>
                         {uploadError && <p className="text-yellow-300 bg-red-500/50 rounded-lg p-2 text-sm text-center mt-4">{uploadError}</p>}
                    </div>

                    {/* Uploaded Materials Card */}
                    <div className="bg-white/10 p-6 rounded-2xl ring-1 ring-white/20">
                        <h3 className="text-xl font-bold text-yellow-300 mb-4">Uploaded Materials</h3>
                        {loadingFiles ? (
                            <div className="flex justify-center items-center p-4">
                                <LoadingSpinner className="w-8 h-8 text-white" />
                            </div>
                        ) : files.length === 0 ? (
                            <div className="text-center text-white/60 italic p-4 bg-black/20 rounded-lg">
                                You haven't uploaded any curriculum materials yet.
                            </div>
                        ) : (
                            <ul className="space-y-3 max-h-60 overflow-y-auto">
                                {files.map(file => (
                                    <li key={file.id} className="bg-black/30 p-3 rounded-lg flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-4 truncate">
                                            <ClipboardDocumentIcon className="w-6 h-6 text-white/70 flex-shrink-0" />
                                            <div className="truncate">
                                                <span className="text-white font-medium truncate block">{file.name}</span>
                                                <span className="text-xs text-white/50">Uploaded {formatTimeAgo(file.created_at)}</span>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => handleDeleteFile(file)}
                                            disabled={deletingFileId === file.id}
                                            className="flex-shrink-0 p-2 rounded-full hover:bg-red-500/20 text-white/60 hover:text-red-400 transition-colors"
                                            aria-label={`Delete ${file.name}`}
                                        >
                                            {deletingFileId === file.id ? <LoadingSpinner className="w-5 h-5"/> : <TrashIcon className="w-5 h-5" />}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};