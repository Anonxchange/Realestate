import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Film,
  Image as ImageIcon,
  Layers,
  Link as LinkIcon,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { supabase } from '../supabase';
import type { PropertyFloorPlan, PropertyVideo } from '../data/velorasData';

const STORAGE_BUCKET = 'listing-media';
const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_GALLERY_PHOTOS = 20;
const MAX_VIDEOS = 8;
const MAX_FLOOR_PLANS = 10;

const ALLOWED_IMAGE_TYPES: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

const ALLOWED_VIDEO_TYPES: Readonly<Record<string, string>> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

export interface ParsedVideoSource {
  type: 'direct' | 'youtube' | 'vimeo' | 'link';
  embedUrl: string;
}

export function parsePropertyVideoUrl(rawUrl: string): ParsedVideoSource {
  const url = rawUrl.trim();
  if (!url) return { type: 'link', embedUrl: '' };

  // Direct MP4 / WebM / MOV files or Supabase Storage videos
  if (
    /\.(mp4|webm|mov)(\?.*)?$/i.test(url) ||
    url.includes('/storage/v1/object/public/listing-media/videos/')
  ) {
    return { type: 'direct', embedUrl: url };
  }

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return {
          type: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${v}`,
        };
      }
      const shortsMatch = parsed.pathname.match(/^\/(?:shorts|embed)\/([a-zA-Z0-9_-]{6,20})/);
      if (shortsMatch) {
        return {
          type: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}`,
        };
      }
    }

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          type: 'youtube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/\/(?:video\/)?(\d{5,15})/);
      if (match) {
        return {
          type: 'vimeo',
          embedUrl: `https://player.vimeo.com/video/${match[1]}`,
        };
      }
    }
  } catch {
    // Non-absolute URL (e.g. /assets/veloras/media/...)
    if (url.startsWith('/') && /\.(mp4|webm|mov)$/i.test(url)) {
      return { type: 'direct', embedUrl: url };
    }
  }

  return { type: 'link', embedUrl: url };
}

function isSafeMediaUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 600) return false;
  return trimmed.startsWith('/') || /^https?:\/\/[^\s"'<>]+$/i.test(trimmed);
}

function buildRandomKey(folder: 'images' | 'videos', ext: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${folder}/${Date.now()}-${rand}.${ext}`;
}

async function uploadMediaFileToSupabase(
  file: File,
  kind: 'image' | 'video'
): Promise<string> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to upload files.'
    );
  }

  const allowedMap = kind === 'image' ? ALLOWED_IMAGE_TYPES : ALLOWED_VIDEO_TYPES;
  const maxBytes = kind === 'image' ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  const extFromType = allowedMap[file.type.toLowerCase()];
  const fileExtMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
  const extFromName = fileExtMatch ? fileExtMatch[1] : '';
  const validExts = new Set(Object.values(allowedMap));
  const ext = extFromType || (validExts.has(extFromName) ? extFromName : '');

  if (!ext) {
    throw new Error(
      kind === 'image'
        ? 'Unsupported image format. Use JPG, PNG, WebP, or AVIF.'
        : 'Unsupported video format. Use MP4, WebM, or MOV.'
    );
  }

  if (file.size > maxBytes) {
    throw new Error(
      kind === 'image'
        ? `"${file.name}" exceeds the 12 MB image upload limit.`
        : `"${file.name}" exceeds the 50 MB video upload limit.`
    );
  }

  const objectPath = buildRandomKey(kind === 'image' ? 'images' : 'videos', ext);
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, file, {
      cacheControl: '31536000',
      contentType: file.type || (kind === 'image' ? `image/${ext}` : `video/${ext}`),
      upsert: false,
    });

  if (error) {
    const msg = error.message || 'Upload failed.';
    if (/bucket.*not found|row-level security|not authorized/i.test(msg)) {
      throw new Error(
        `Supabase Storage bucket "${STORAGE_BUCKET}" needs to be initialized. Run the latest schema.sql Storage block in Supabase SQL Editor, then retry.`
      );
    }
    throw new Error(msg);
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectPath);
  if (!data?.publicUrl) {
    throw new Error('Upload succeeded but public URL could not be resolved.');
  }
  return data.publicUrl;
}

interface PhotoPreset {
  label: string;
  url: string;
}

interface ListingMediaManagerProps {
  coverImage: string;
  gallery: string[];
  videos: PropertyVideo[];
  floorPlans?: PropertyFloorPlan[];
  photoPresets: readonly PhotoPreset[];
  onChangeCover: (nextUrl: string) => void;
  onChangeGallery: (nextGallery: string[]) => void;
  onChangeVideos: (nextVideos: PropertyVideo[]) => void;
  onChangeFloorPlans?: (nextFloorPlans: PropertyFloorPlan[]) => void;
}

export function ListingMediaManager({
  coverImage,
  gallery,
  videos,
  floorPlans = [],
  photoPresets,
  onChangeCover,
  onChangeGallery,
  onChangeVideos,
  onChangeFloorPlans,
}: ListingMediaManagerProps) {
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [replacingPhotoIdx, setReplacingPhotoIdx] = useState<number | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [replacingVideoId, setReplacingVideoId] = useState<string | null>(null);
  const [uploadingFloorPlan, setUploadingFloorPlan] = useState(false);

  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newFloorPlanTitle, setNewFloorPlanTitle] = useState('');
  const [newFloorPlanUrl, setNewFloorPlanUrl] = useState('');
  const [dragTarget, setDragTarget] = useState<'gallery' | 'video' | null>(null);
  const [mediaNotice, setMediaNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const replacePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const replaceVideoInputRef = useRef<HTMLInputElement | null>(null);
  const floorPlanInputRef = useRef<HTMLInputElement | null>(null);
  const pendingReplacePhotoIdxRef = useRef<number | null>(null);
  const pendingReplaceVideoIdRef = useRef<string | null>(null);

  async function handleCoverUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setMediaNotice(null);
    try {
      const publicUrl = await uploadMediaFileToSupabase(file, 'image');
      onChangeCover(publicUrl);
      if (!gallery.includes(publicUrl)) {
        onChangeGallery([publicUrl, ...gallery].slice(0, MAX_GALLERY_PHOTOS));
      }
      setMediaNotice({
        type: 'success',
        text: `Cover photo "${file.name}" uploaded. Click Save Changes to publish.`,
      });
    } catch (err) {
      setMediaNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to upload cover photo.',
      });
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  }

  async function handleGalleryUploads(files: FileList | null) {
    if (!files || files.length === 0) return;
    const remainingSlots = Math.max(0, MAX_GALLERY_PHOTOS - gallery.length);
    if (remainingSlots === 0) {
      setMediaNotice({
        type: 'error',
        text: `Maximum ${MAX_GALLERY_PHOTOS} gallery photos reached. Remove a photo first to upload more.`,
      });
      return;
    }

    setUploadingGallery(true);
    setMediaNotice(null);
    const batch = Array.from(files).slice(0, remainingSlots);
    const uploadedUrls: string[] = [];
    const errors: string[] = [];

    for (const file of batch) {
      try {
        const publicUrl = await uploadMediaFileToSupabase(file, 'image');
        uploadedUrls.push(publicUrl);
      } catch (err) {
        errors.push(
          err instanceof Error ? err.message : `Failed to upload ${file.name}.`
        );
      }
    }

    if (uploadedUrls.length > 0) {
      const merged = [...gallery];
      for (const u of uploadedUrls) {
        if (!merged.includes(u) && merged.length < MAX_GALLERY_PHOTOS) {
          merged.push(u);
        }
      }
      onChangeGallery(merged);
      if (!coverImage.trim()) {
        onChangeCover(uploadedUrls[0]);
      }
    }

    if (errors.length > 0) {
      setMediaNotice({ type: 'error', text: errors[0] });
    } else if (uploadedUrls.length > 0) {
      setMediaNotice({
        type: 'success',
        text: `Uploaded ${uploadedUrls.length} gallery ${
          uploadedUrls.length === 1 ? 'photo' : 'photos'
        }. Click Save Changes to publish.`,
      });
    }

    setUploadingGallery(false);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  }

  async function handleReplaceExistingPhoto(files: FileList | null) {
    const file = files?.[0];
    const targetIdx = pendingReplacePhotoIdxRef.current;
    pendingReplacePhotoIdxRef.current = null;
    if (!file || targetIdx === null || targetIdx < 0 || targetIdx >= gallery.length) {
      return;
    }

    setReplacingPhotoIdx(targetIdx);
    setMediaNotice(null);
    try {
      const oldUrl = gallery[targetIdx];
      const publicUrl = await uploadMediaFileToSupabase(file, 'image');
      const next = [...gallery];
      next[targetIdx] = publicUrl;
      onChangeGallery(next);
      if (coverImage === oldUrl) {
        onChangeCover(publicUrl);
      }
      setMediaNotice({
        type: 'success',
        text: `Replaced photo #${targetIdx + 1} with "${file.name}".`,
      });
    } catch (err) {
      setMediaNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to replace photo.',
      });
    } finally {
      setReplacingPhotoIdx(null);
      if (replacePhotoInputRef.current) replacePhotoInputRef.current.value = '';
    }
  }

  function handleAddPhotoByUrl() {
    const trimmed = newPhotoUrl.trim();
    if (!isSafeMediaUrl(trimmed)) {
      setMediaNotice({
        type: 'error',
        text: 'Enter a valid image URL starting with https:// or /.',
      });
      return;
    }
    if (gallery.length >= MAX_GALLERY_PHOTOS) {
      setMediaNotice({
        type: 'error',
        text: `Maximum ${MAX_GALLERY_PHOTOS} gallery photos reached.`,
      });
      return;
    }
    if (!gallery.includes(trimmed)) {
      onChangeGallery([...gallery, trimmed]);
    }
    setNewPhotoUrl('');
    setMediaNotice({ type: 'success', text: 'Photo URL added to gallery.' });
  }

  function handleMovePhoto(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= gallery.length) return;
    const next = [...gallery];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeGallery(next);
  }

  function handleRemovePhoto(index: number) {
    const removed = gallery[index];
    const next = gallery.filter((_, i) => i !== index);
    onChangeGallery(next);
    if (removed === coverImage && next.length > 0) {
      onChangeCover(next[0]);
    }
  }

  async function handleVideoUploads(files: FileList | null) {
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, MAX_VIDEOS - videos.length);
    if (remaining === 0) {
      setMediaNotice({
        type: 'error',
        text: `Maximum ${MAX_VIDEOS} videos per property reached.`,
      });
      return;
    }

    setUploadingVideo(true);
    setMediaNotice(null);
    const batch = Array.from(files).slice(0, remaining);
    const added: PropertyVideo[] = [];
    const errors: string[] = [];

    for (const file of batch) {
      try {
        const publicUrl = await uploadMediaFileToSupabase(file, 'video');
        const cleanTitle = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim()
          .slice(0, 90);
        added.push({
          id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: publicUrl,
          title: cleanTitle || `Property Tour Video ${videos.length + added.length + 1}`,
          kind: 'upload',
        });
      } catch (err) {
        errors.push(
          err instanceof Error ? err.message : `Failed to upload ${file.name}.`
        );
      }
    }

    if (added.length > 0) {
      onChangeVideos([...videos, ...added].slice(0, MAX_VIDEOS));
    }

    if (errors.length > 0) {
      setMediaNotice({ type: 'error', text: errors[0] });
    } else if (added.length > 0) {
      setMediaNotice({
        type: 'success',
        text: `Uploaded ${added.length} property ${
          added.length === 1 ? 'video' : 'videos'
        }. Click Save Changes to publish.`,
      });
    }

    setUploadingVideo(false);
    if (videoInputRef.current) videoInputRef.current.value = '';
  }

  async function handleReplaceExistingVideo(files: FileList | null) {
    const file = files?.[0];
    const targetId = pendingReplaceVideoIdRef.current;
    pendingReplaceVideoIdRef.current = null;
    if (!file || !targetId) return;

    setReplacingVideoId(targetId);
    setMediaNotice(null);
    try {
      const publicUrl = await uploadMediaFileToSupabase(file, 'video');
      onChangeVideos(
        videos.map((v) =>
          v.id === targetId ? { ...v, url: publicUrl, kind: 'upload' } : v
        )
      );
      setMediaNotice({
        type: 'success',
        text: `Replaced video file with "${file.name}".`,
      });
    } catch (err) {
      setMediaNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to replace video.',
      });
    } finally {
      setReplacingVideoId(null);
      if (replaceVideoInputRef.current) replaceVideoInputRef.current.value = '';
    }
  }

  function handleAddVideoByUrl() {
    const trimmed = newVideoUrl.trim();
    if (!isSafeMediaUrl(trimmed)) {
      setMediaNotice({
        type: 'error',
        text: 'Enter a valid YouTube, Vimeo, or MP4/WebM video URL starting with https://.',
      });
      return;
    }
    if (videos.length >= MAX_VIDEOS) {
      setMediaNotice({
        type: 'error',
        text: `Maximum ${MAX_VIDEOS} videos per property reached.`,
      });
      return;
    }
    const nextVideo: PropertyVideo = {
      id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: trimmed,
      title:
        newVideoTitle.trim().slice(0, 120) ||
        `Property Walkthrough ${videos.length + 1}`,
      kind: 'external',
    };
    onChangeVideos([...videos, nextVideo]);
    setNewVideoTitle('');
    setNewVideoUrl('');
    setMediaNotice({ type: 'success', text: 'Video link added to listing.' });
  }

  async function handleFloorPlanUploads(files: FileList | null) {
    if (!files || files.length === 0 || !onChangeFloorPlans) return;
    const remaining = Math.max(0, MAX_FLOOR_PLANS - floorPlans.length);
    if (remaining === 0) {
      setMediaNotice({
        type: 'error',
        text: `Maximum ${MAX_FLOOR_PLANS} floor plans per property reached.`,
      });
      return;
    }

    setUploadingFloorPlan(true);
    setMediaNotice(null);
    const batch = Array.from(files).slice(0, remaining);
    const added: PropertyFloorPlan[] = [];
    const errors: string[] = [];

    for (const file of batch) {
      try {
        const publicUrl = await uploadMediaFileToSupabase(file, 'image');
        const cleanTitle = file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim()
          .slice(0, 90);
        added.push({
          id: `fp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: publicUrl,
          title:
            cleanTitle || `Level ${floorPlans.length + added.length + 1} Floor Plan`,
        });
      } catch (err) {
        errors.push(
          err instanceof Error ? err.message : `Failed to upload ${file.name}.`
        );
      }
    }

    if (added.length > 0) {
      onChangeFloorPlans([...floorPlans, ...added].slice(0, MAX_FLOOR_PLANS));
    }
    if (errors.length > 0) {
      setMediaNotice({ type: 'error', text: errors[0] });
    } else if (added.length > 0) {
      setMediaNotice({
        type: 'success',
        text: `Uploaded ${added.length} architectural floor ${
          added.length === 1 ? 'plan' : 'plans'
        }. Click Save Changes to publish.`,
      });
    }
    setUploadingFloorPlan(false);
    if (floorPlanInputRef.current) floorPlanInputRef.current.value = '';
  }

  function handleAddFloorPlanByUrl() {
    if (!onChangeFloorPlans) return;
    const trimmed = newFloorPlanUrl.trim();
    if (!isSafeMediaUrl(trimmed)) {
      setMediaNotice({
        type: 'error',
        text: 'Enter a valid floor plan image URL starting with https:// or /.',
      });
      return;
    }
    if (floorPlans.length >= MAX_FLOOR_PLANS) {
      setMediaNotice({
        type: 'error',
        text: `Maximum ${MAX_FLOOR_PLANS} floor plans reached.`,
      });
      return;
    }
    onChangeFloorPlans([
      ...floorPlans,
      {
        id: `fp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: trimmed,
        title:
          newFloorPlanTitle.trim().slice(0, 120) ||
          `Level ${floorPlans.length + 1} Floor Plan`,
      },
    ]);
    setNewFloorPlanTitle('');
    setNewFloorPlanUrl('');
    setMediaNotice({ type: 'success', text: 'Floor plan added to listing.' });
  }

  return (
    <div className="veloras-media-studio">
      <div className="veloras-media-studio-head">
        <div>
          <h3 className="veloras-media-studio-title">
            Property Media Studio — Photos, Videos &amp; Floor Plans
          </h3>
          <p className="veloras-media-studio-sub">
            Upload new photos, walkthrough videos, and architectural floor plans
            directly from your device, or replace and reorder existing media.
          </p>
        </div>
        <div className="veloras-media-counts">
          <span>
            <ImageIcon size={14} /> {gallery.length} / {MAX_GALLERY_PHOTOS} Photos
          </span>
          <span>
            <Film size={14} /> {videos.length} / {MAX_VIDEOS} Videos
          </span>
          {onChangeFloorPlans && (
            <span>
              <Layers size={14} /> {floorPlans.length} / {MAX_FLOOR_PLANS} Plans
            </span>
          )}
        </div>
      </div>

      {mediaNotice && (
        <p
          className={
            mediaNotice.type === 'error'
              ? 'veloras-portal-error'
              : 'veloras-saved-notice'
          }
          style={{ marginTop: 0, marginBottom: 16, maxWidth: 'none' }}
          role="status"
        >
          {mediaNotice.text}
        </p>
      )}

      {/* Hidden reusable file inputs */}
      <input
        ref={coverInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        style={{ display: 'none' }}
        onChange={(e) => void handleCoverUpload(e.target.files)}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => void handleGalleryUploads(e.target.files)}
      />
      <input
        ref={replacePhotoInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        style={{ display: 'none' }}
        onChange={(e) => void handleReplaceExistingPhoto(e.target.files)}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => void handleVideoUploads(e.target.files)}
      />
      <input
        ref={replaceVideoInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        style={{ display: 'none' }}
        onChange={(e) => void handleReplaceExistingVideo(e.target.files)}
      />

      {/* 1. Cover / Hero Image */}
      <div className="veloras-media-block">
        <div className="veloras-media-block-head">
          <span className="veloras-media-block-label">1. Cover / Hero Photo *</span>
          <button
            type="button"
            className="veloras-portal-primary-btn sm"
            disabled={uploadingCover}
            onClick={() => coverInputRef.current?.click()}
          >
            <Upload size={14} />
            <span>
              {uploadingCover ? 'Uploading Cover...' : 'Upload New Cover Photo'}
            </span>
          </button>
        </div>

        <div className="veloras-media-cover-row">
          <div className="veloras-media-cover-thumb">
            {coverImage ? (
              <img src={coverImage} alt="Listing cover preview" />
            ) : (
              <div className="veloras-media-empty-box">No Cover Selected</div>
            )}
          </div>
          <div className="veloras-media-cover-controls">
            <label htmlFor="adm-image" className="veloras-media-mini-label">
              Cover Image URL (auto-filled when you upload)
            </label>
            <input
              id="adm-image"
              type="text"
              className="form-field w-input"
              maxLength={600}
              required
              value={coverImage}
              onChange={(e) => onChangeCover(e.target.value)}
            />

            <div className="veloras-preset-picker" style={{ marginTop: 10 }}>
              <span className="veloras-preset-label">
                Or quick-pick from Aurelian&apos;s Architectural Library:
              </span>
              <div className="veloras-preset-thumbs">
                {photoPresets.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    className={`veloras-preset-btn${
                      coverImage === preset.url ? ' is-selected' : ''
                    }`}
                    onClick={() => {
                      onChangeCover(preset.url);
                      if (!gallery.includes(preset.url)) {
                        onChangeGallery(
                          [preset.url, ...gallery].slice(0, MAX_GALLERY_PHOTOS)
                        );
                      }
                    }}
                    title={preset.label}
                  >
                    <img src={preset.url} alt={preset.label} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Gallery Photos (Edit Existing & Upload Multiple) */}
      <div className="veloras-media-block">
        <div className="veloras-media-block-head">
          <span className="veloras-media-block-label">
            2. Photo Gallery — Edit Existing or Upload Multiple
          </span>
          <button
            type="button"
            className="veloras-portal-primary-btn sm"
            disabled={uploadingGallery}
            onClick={() => galleryInputRef.current?.click()}
          >
            <Upload size={14} />
            <span>
              {uploadingGallery ? 'Uploading Photos...' : 'Upload Gallery Photos'}
            </span>
          </button>
        </div>

        <div
          className={`veloras-media-dropzone${
            dragTarget === 'gallery' ? ' is-dragging' : ''
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragTarget('gallery');
          }}
          onDragLeave={() => setDragTarget(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragTarget(null);
            void handleGalleryUploads(e.dataTransfer.files);
          }}
          onClick={() => galleryInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              galleryInputRef.current?.click();
            }
          }}
        >
          <Upload size={18} />
          <span>
            {uploadingGallery
              ? 'Uploading images to Supabase Storage...'
              : 'Drag & drop photos here, or click to select multiple JPG / PNG / WebP files (up to 12 MB each)'}
          </span>
        </div>

        <div className="veloras-media-url-row">
          <input
            type="text"
            className="form-field w-input"
            placeholder="Or paste an image URL (https://...) and click Add Photo"
            value={newPhotoUrl}
            onChange={(e) => setNewPhotoUrl(e.target.value)}
            aria-label="Add gallery photo by URL"
          />
          <button
            type="button"
            className="veloras-portal-outline-btn sm"
            onClick={handleAddPhotoByUrl}
          >
            <LinkIcon size={14} />
            <span>Add URL</span>
          </button>
        </div>

        {gallery.length > 0 && (
          <div className="veloras-media-gallery-grid">
            {gallery.map((url, idx) => {
              const isCover = url === coverImage;
              const isReplacing = replacingPhotoIdx === idx;
              return (
                <div
                  key={`${url}-${idx}`}
                  className={`veloras-media-photo-card${
                    isCover ? ' is-cover' : ''
                  }`}
                >
                  <div className="veloras-media-photo-frame">
                    <img src={url} alt={`Property gallery photo ${idx + 1}`} />
                    <span className="veloras-media-photo-index">#{idx + 1}</span>
                    {isCover && (
                      <span className="veloras-media-cover-chip">
                        <Star size={11} fill="currentColor" /> Cover
                      </span>
                    )}
                  </div>
                  <div className="veloras-media-photo-actions">
                    {!isCover && (
                      <button
                        type="button"
                        className="veloras-media-chip-btn"
                        title="Make this the main cover photo"
                        onClick={() => onChangeCover(url)}
                      >
                        Set Cover
                      </button>
                    )}
                    <button
                      type="button"
                      className="veloras-media-chip-btn"
                      disabled={isReplacing}
                      title="Upload a new file to replace this existing photo"
                      onClick={() => {
                        pendingReplacePhotoIdxRef.current = idx;
                        replacePhotoInputRef.current?.click();
                      }}
                    >
                      <RefreshCw size={12} />
                      <span>{isReplacing ? '...' : 'Replace'}</span>
                    </button>
                    <button
                      type="button"
                      className="veloras-media-icon-btn"
                      disabled={idx === 0}
                      aria-label="Move photo left"
                      title="Move left"
                      onClick={() => handleMovePhoto(idx, -1)}
                    >
                      <ArrowLeft size={13} />
                    </button>
                    <button
                      type="button"
                      className="veloras-media-icon-btn"
                      disabled={idx === gallery.length - 1}
                      aria-label="Move photo right"
                      title="Move right"
                      onClick={() => handleMovePhoto(idx, 1)}
                    >
                      <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      className="veloras-media-icon-btn is-danger"
                      aria-label={`Remove photo ${idx + 1}`}
                      title="Remove photo"
                      onClick={() => handleRemovePhoto(idx)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Property Videos & Virtual Tours */}
      <div className="veloras-media-block">
        <div className="veloras-media-block-head">
          <span className="veloras-media-block-label">
            3. Property Videos &amp; Virtual Tours
          </span>
          <button
            type="button"
            className="veloras-portal-primary-btn sm"
            disabled={uploadingVideo}
            onClick={() => videoInputRef.current?.click()}
          >
            <Film size={14} />
            <span>
              {uploadingVideo ? 'Uploading Video...' : 'Upload Video File'}
            </span>
          </button>
        </div>

        <div
          className={`veloras-media-dropzone${
            dragTarget === 'video' ? ' is-dragging' : ''
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragTarget('video');
          }}
          onDragLeave={() => setDragTarget(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragTarget(null);
            void handleVideoUploads(e.dataTransfer.files);
          }}
          onClick={() => videoInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              videoInputRef.current?.click();
            }
          }}
        >
          <Film size={18} />
          <span>
            {uploadingVideo
              ? 'Uploading video to Supabase Storage...'
              : 'Drag & drop MP4, WebM, or MOV walkthrough videos here, or click to upload (up to 50 MB each)'}
          </span>
        </div>

        <div className="veloras-media-video-url-grid">
          <input
            type="text"
            className="form-field w-input"
            placeholder="Video title (e.g. Aerial Drone Tour)"
            maxLength={120}
            value={newVideoTitle}
            onChange={(e) => setNewVideoTitle(e.target.value)}
            aria-label="Video title"
          />
          <input
            type="text"
            className="form-field w-input"
            placeholder="YouTube, Vimeo, or direct MP4 URL (https://...)"
            maxLength={600}
            value={newVideoUrl}
            onChange={(e) => setNewVideoUrl(e.target.value)}
            aria-label="Video URL"
          />
          <button
            type="button"
            className="veloras-portal-outline-btn sm"
            onClick={handleAddVideoByUrl}
          >
            <LinkIcon size={14} />
            <span>Add Video Link</span>
          </button>
        </div>

        {videos.length > 0 && (
          <div className="veloras-media-video-list">
            {videos.map((vid, idx) => {
              const parsed = parsePropertyVideoUrl(vid.url);
              const isReplacing = replacingVideoId === vid.id;
              return (
                <div key={vid.id} className="veloras-media-video-card">
                  <div className="veloras-media-video-preview">
                    {parsed.type === 'direct' ? (
                      <video
                        src={parsed.embedUrl}
                        controls
                        preload="metadata"
                        playsInline
                      />
                    ) : parsed.type === 'youtube' || parsed.type === 'vimeo' ? (
                      <iframe
                        src={parsed.embedUrl}
                        title={vid.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <div className="veloras-media-video-link-box">
                        <Film size={20} />
                        <span>External Video Link</span>
                      </div>
                    )}
                  </div>

                  <div className="veloras-media-video-meta">
                    <label className="veloras-media-mini-label">
                      Video Title #{idx + 1}
                    </label>
                    <input
                      type="text"
                      className="form-field w-input"
                      maxLength={120}
                      value={vid.title}
                      onChange={(e) =>
                        onChangeVideos(
                          videos.map((v) =>
                            v.id === vid.id ? { ...v, title: e.target.value } : v
                          )
                        )
                      }
                    />
                    <p className="veloras-media-video-url-text">{vid.url}</p>
                    <div className="veloras-media-photo-actions">
                      <button
                        type="button"
                        className="veloras-media-chip-btn"
                        disabled={isReplacing}
                        onClick={() => {
                          pendingReplaceVideoIdRef.current = vid.id;
                          replaceVideoInputRef.current?.click();
                        }}
                      >
                        <RefreshCw size={12} />
                        <span>
                          {isReplacing ? 'Replacing...' : 'Replace Video File'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="veloras-media-icon-btn is-danger"
                        aria-label={`Remove video ${vid.title}`}
                        onClick={() =>
                          onChangeVideos(videos.filter((v) => v.id !== vid.id))
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Architectural Floor Plans */}
      {onChangeFloorPlans && (
        <div className="veloras-media-block">
          <input
            ref={floorPlanInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => void handleFloorPlanUploads(e.target.files)}
          />
          <div className="veloras-media-block-head">
            <span className="veloras-media-block-label">
              4. Architectural Floor Plans (Shown on Property Page &amp; PDF Brochure)
            </span>
            <button
              type="button"
              className="veloras-portal-primary-btn sm"
              disabled={uploadingFloorPlan}
              onClick={() => floorPlanInputRef.current?.click()}
            >
              <Layers size={14} />
              <span>
                {uploadingFloorPlan
                  ? 'Uploading Floor Plan...'
                  : 'Upload Floor Plan Image'}
              </span>
            </button>
          </div>

          <div className="veloras-media-video-url-grid">
            <input
              type="text"
              className="form-field w-input"
              placeholder="Level label (e.g. Main Residence Ground Floor)"
              maxLength={120}
              value={newFloorPlanTitle}
              onChange={(e) => setNewFloorPlanTitle(e.target.value)}
              aria-label="Floor plan title"
            />
            <input
              type="text"
              className="form-field w-input"
              placeholder="Floor plan image URL (https://...)"
              maxLength={600}
              value={newFloorPlanUrl}
              onChange={(e) => setNewFloorPlanUrl(e.target.value)}
              aria-label="Floor plan URL"
            />
            <button
              type="button"
              className="veloras-portal-outline-btn sm"
              onClick={handleAddFloorPlanByUrl}
            >
              <LinkIcon size={14} />
              <span>Add Plan URL</span>
            </button>
          </div>

          {floorPlans.length > 0 && (
            <div className="veloras-media-gallery-grid">
              {floorPlans.map((fp) => (
                <div key={fp.id} className="veloras-media-photo-card">
                  <div className="veloras-media-photo-frame">
                    <img src={fp.url} alt={fp.title} />
                  </div>
                  <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <input
                      type="text"
                      className="form-field w-input"
                      style={{ height: 36, fontSize: 13 }}
                      maxLength={120}
                      value={fp.title}
                      onChange={(e) =>
                        onChangeFloorPlans(
                          floorPlans.map((item) =>
                            item.id === fp.id
                              ? { ...item, title: e.target.value }
                              : item
                          )
                        )
                      }
                    />
                    <button
                      type="button"
                      className="veloras-media-icon-btn is-danger"
                      style={{ alignSelf: 'flex-end' }}
                      aria-label={`Remove floor plan ${fp.title}`}
                      onClick={() =>
                        onChangeFloorPlans(
                          floorPlans.filter((item) => item.id !== fp.id)
                        )
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
