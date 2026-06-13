import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/design-system/Card';
import { HStack } from '@/components/ui/Stack';
import { Button } from '@/components/ui/button';
import { HStack } from '@/components/ui/Stack';
import { Alert, AlertDescription } from '@/design-system/Alert';
import { HStack } from '@/components/ui/Stack';
import { FileText, Download, ZoomIn, ZoomOut, AlertTriangle } from 'lucide-react';

interface PDFViewerProps {
  fileUrl: string;
  fileName: string;
}

export function PDFViewer({ fileUrl, fileName }: PDFViewerProps) {
  const [zoom, setZoom] = useState(100);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className={cn("flex items-center gap-2")}>
              <FileText className="h-5 w-5" />
              {fileName}
            </CardTitle>
            <CardDescription>Original PDF statement</CardDescription>
          </div>
          <div className={cn("flex items-center gap-2")}>
            <Button variant="outline" size="sm" onClick={() => setZoom(Math.max(50, zoom - 25))}>
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground">{zoom}%</span>
            <Button variant="outline" size="sm" onClick={() => setZoom(Math.min(200, zoom + 25))}>
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {error ? (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <div className="border rounded-lg overflow-auto bg-muted/10" style={{ height: '600px' }}>
            <iframe
              src={fileUrl}
              className="w-full h-full"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top left' }}
              title={fileName}
              onError={() =>
                setError('Failed to load PDF. The file may be corrupted or unavailable.')
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
