import React from 'react';
import type { Property } from '@/src/shared/types/models';
import { saveImage } from '@/src/shared/utils/pwa';
import { usePhotoEditorCanvas } from './image-editor/usePhotoEditorCanvas';
import { useSendAnnotatedPhoto } from './image-editor/useSendAnnotatedPhoto';
import { PhotoEditorToolbar } from './image-editor/PhotoEditorToolbar';
import { PhotoSentDialog } from './image-editor/PhotoSentDialog';

interface ImageEditorModalProps {
  imageUrl: string;
  property: Property;
  onClose: () => void;
}

/**
 * Draw on a listing photo (mouse or touch), then download it or send it to
 * the seller's chat.
 */
export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({ imageUrl, property, onClose }) => {
  const editor = usePhotoEditorCanvas(imageUrl);
  const sending = useSendAnnotatedPhoto(property.id, editor.canvasRef, onClose);

  const handleDownload = async () => {
    const canvas = editor.canvasRef.current;
    if (!canvas) return;
    await saveImage(canvas.toDataURL('image/png'), `property-${property.id}-annotated.png`).catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-[1100] bg-black flex flex-col">
      <PhotoEditorToolbar
        onClose={onClose}
        color={editor.color}
        setColor={editor.setColor}
        lineWidth={editor.lineWidth}
        setLineWidth={editor.setLineWidth}
        canUndo={editor.canUndo}
        onUndo={editor.undo}
        onDownload={handleDownload}
        isSending={sending.isSending}
        onSend={sending.send}
      />

      {/* Canvas container - fills remaining space */}
      <div ref={editor.containerRef} className="flex-1 relative overflow-hidden bg-neutral-900">
        <canvas
          ref={editor.canvasRef}
          {...editor.pointerHandlers}
          className="w-full h-full cursor-crosshair touch-none"
        />

        {/* Loading indicator */}
        {!editor.imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin w-8 h-8 border-2 border-white border-t-transparent rounded-full" />
          </div>
        )}
      </div>

      {sending.showSuccessDialog && <PhotoSentDialog onGoToChat={sending.goToChat} onClose={sending.closeAfterSending} />}
    </div>
  );
};
