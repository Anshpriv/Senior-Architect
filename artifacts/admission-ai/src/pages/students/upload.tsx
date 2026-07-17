import { useState, useCallback } from 'react';
import { useParams, useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UploadCloud, FileType, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useGetStudent, useUploadDocuments, getGetStudentQueryKey } from '@workspace/api-client-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';

const DOCUMENT_TYPES = [
  'Aadhaar Card', '10th Marksheet', '12th Marksheet', 'Graduation Marksheet',
  'Leaving Certificate', 'Transfer Certificate', 'Migration Certificate',
  'CET Scorecard', 'Domicile Certificate', 'Caste Certificate',
  'Birth Certificate', 'Bank Passbook', 'Photo', 'Any Other'
];

interface UploadFile {
  file: File;
  id: string;
  type: string;
  progress: number;
  status: 'pending' | 'uploading' | 'done' | 'error';
}

export default function StudentUpload() {
  const { id } = useParams<{ id: string }>();
  const studentId = parseInt(id);
  const [, setLocation] = useLocation();
  
  const { data: profile } = useGetStudent(studentId, { query: { enabled: !!studentId, queryKey: getGetStudentQueryKey(studentId) } });
  const student = profile?.student;
  
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(Array.from(e.target.files));
    }
  };

  const addFiles = (newFiles: File[]) => {
    const fileObjects: UploadFile[] = newFiles.map((file, index) => {
      // Try to guess document type from filename
      const fileName = file.name.toLowerCase();
      let guessType = 'Any Other';
      
      if (fileName.includes('aadhaar')) guessType = 'Aadhaar Card';
      else if (fileName.includes('10th') || fileName.includes('ssc')) guessType = '10th Marksheet';
      else if (fileName.includes('12th') || fileName.includes('hsc')) guessType = '12th Marksheet';
      else if (fileName.includes('photo')) guessType = 'Photo';
      else if (fileName.includes('cet')) guessType = 'CET Scorecard';

      return {
        file,
        id: `${file.name}-${Date.now()}-${index}`,
        type: guessType,
        progress: 0,
        status: 'pending'
      };
    });
    
    setFiles(prev => [...prev, ...fileObjects]);
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const updateFileType = (id: string, type: string) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, type } : f));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    
    setIsUploading(true);
    
    // Process files one by one to show progress
    for (let i = 0; i < files.length; i++) {
      if (files[i].status === 'done') continue;
      
      setFiles(prev => prev.map(f => f.id === files[i].id ? { ...f, status: 'uploading', progress: 30 } : f));
      
      const formData = new FormData();
      formData.append('file', files[i].file);
      formData.append('studentId', studentId.toString());
      formData.append('documentType', files[i].type);
      
      try {
        setFiles(prev => prev.map(f => f.id === files[i].id ? { ...f, progress: 70 } : f));
        
        // Use raw fetch for FormData
        const response = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData,
        });
        
        if (!response.ok) throw new Error('Upload failed');
        
        setFiles(prev => prev.map(f => f.id === files[i].id ? { ...f, status: 'done', progress: 100 } : f));
      } catch (error) {
        setFiles(prev => prev.map(f => f.id === files[i].id ? { ...f, status: 'error', progress: 0 } : f));
        toast.error(`Failed to upload ${files[i].file.name}`);
      }
    }
    
    setIsUploading(false);
    
    // Check if all successful
    const allDone = files.every(f => f.status === 'done');
    if (allDone && files.length > 0) {
      toast.success("All documents uploaded successfully");
      setTimeout(() => {
        setLocation(`/students/${studentId}`);
      }, 1500);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation(`/students/${studentId}`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Upload Documents</h1>
          <p className="text-muted-foreground mt-1">
            Uploading to student: <span className="font-medium text-foreground">{student?.name || 'Loading...'}</span>
          </p>
        </div>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-8">
          <div 
            className="border-2 border-dashed border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors rounded-xl p-12 text-center cursor-pointer"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-upload')?.click()}
          >
            <input 
              type="file" 
              id="file-upload" 
              className="hidden" 
              multiple 
              accept=".pdf,image/*"
              onChange={handleFileInput}
            />
            <div className="bg-background w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm border border-border">
              <UploadCloud className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Drag & Drop files here</h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-6">
              Upload PDF documents or images. You can select multiple files or entire folders. AI processing starts automatically.
            </p>
            <Button variant="secondary" className="pointer-events-none">Browse Files</Button>
          </div>
        </CardContent>
      </Card>

      {files.length > 0 && (
        <Card className="border-none shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
            <div>
              <CardTitle className="text-lg">File Queue ({files.length})</CardTitle>
              <CardDescription>Assign correct document types before uploading</CardDescription>
            </div>
            <Button 
              onClick={handleUpload} 
              disabled={isUploading || files.every(f => f.status === 'done')}
              className="bg-primary hover:bg-primary/90"
            >
              {isUploading ? 'Uploading...' : 'Start Processing'}
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {files.map((fileObj) => (
                <div key={fileObj.id} className="p-4 flex items-center gap-4 hover:bg-muted/30 transition-colors">
                  <div className="h-10 w-10 rounded bg-secondary flex items-center justify-center text-muted-foreground shrink-0">
                    <FileType className="h-5 w-5" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate mb-1">{fileObj.file.name}</p>
                    <div className="flex items-center gap-4">
                      <p className="text-xs text-muted-foreground">{(fileObj.file.size / 1024 / 1024).toFixed(2)} MB</p>
                      
                      {fileObj.status === 'uploading' && (
                        <div className="flex-1 max-w-[200px] flex items-center gap-2">
                          <Progress value={fileObj.progress} className="h-1.5 flex-1" />
                          <span className="text-[10px] text-muted-foreground">{fileObj.progress}%</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="w-48 shrink-0">
                    <Select 
                      value={fileObj.type} 
                      onValueChange={(val) => updateFileType(fileObj.id, val)}
                      disabled={fileObj.status !== 'pending' && fileObj.status !== 'error'}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_TYPES.map(t => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="w-10 flex justify-end shrink-0">
                    {fileObj.status === 'done' ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : fileObj.status === 'error' ? (
                      <AlertCircle className="h-5 w-5 text-destructive" />
                    ) : fileObj.status === 'pending' ? (
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => removeFile(fileObj.id)}>
                        <X className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
