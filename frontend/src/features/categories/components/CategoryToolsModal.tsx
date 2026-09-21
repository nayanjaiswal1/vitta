import { useState } from 'react';
import { GitMerge, Sparkles } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import MergeIconsPanel from './MergeIconsPanel';
import AiSuggestionsPanel from './AiSuggestionsPanel';

interface CategoryToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: any[];
}

export default function CategoryToolsModal({
  isOpen,
  onClose,
  categories,
}: CategoryToolsModalProps) {
  const [tab, setTab] = useState<'manage' | 'ai'>('manage');

  const handleClose = () => {
    setTab('manage');
    onClose();
  };

  const title = (
    <div className="flex items-center gap-3">
      <GitMerge className="h-6 w-6 text-primary" />
      <span className="text-lg font-semibold text-foreground">Category Tools</span>
    </div>
  );

  const footer = (
    <Button variant="outline" onClick={handleClose}>
      Close
    </Button>
  );

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} footer={footer} size="3xl">
      <Tabs value={tab} onValueChange={(v) => setTab(v as 'manage' | 'ai')}>
        <TabsList>
          <TabsTrigger value="manage">
            <GitMerge className="mr-1.5 h-3.5 w-3.5" />
            Merge &amp; Icons
          </TabsTrigger>
          <TabsTrigger value="ai">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            AI Suggestions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="manage" className="mt-4">
          <MergeIconsPanel categories={categories} />
        </TabsContent>
        <TabsContent value="ai" className="mt-4">
          <AiSuggestionsPanel categories={categories} />
        </TabsContent>
      </Tabs>
    </Modal>
  );
}
