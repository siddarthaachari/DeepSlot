import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Upload,
  FileText,
  User,
  Image,
  CheckCircle,
  X,
} from 'lucide-react';

interface DocumentItem {
  id: string;
  title: string;
  description: string;
  accept: string;
  file: File | null;
}

const DocumentCenter = () => {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const [documents, setDocuments] = useState<DocumentItem[]>([
    {
      id: 'aadhaar',
      title: 'Aadhaar Card',
      description: 'Upload your Aadhaar card',
      accept: '.pdf,.jpg,.jpeg,.png',
      file: null,
    },
    {
      id: 'photo',
      title: 'Photo',
      description: 'Upload your recent passport-size photo',
      accept: '.jpg,.jpeg,.png',
      file: null,
    },
    {
      id: 'property',
      title: 'Property Document',
      description: 'Upload the property document',
      accept: '.pdf,.jpg,.jpeg,.png',
      file: null,
    },
    {
      id: 'sale-deed',
      title: 'Sale Deed',
      description: 'Upload your sale deed',
      accept: '.pdf,.jpg,.jpeg,.png',
      file: null,
    },
  ]);

  const [message, setMessage] = useState('');

  const handleFileChange = (
    id: string,
    file: File | undefined
  ) => {
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setMessage('File size must be less than 10 MB.');
      return;
    }

    setDocuments((previous) =>
      previous.map((document) =>
        document.id === id
          ? { ...document, file }
          : document
      )
    );

    setMessage('');
  };

  const removeFile = (id: string) => {
    setDocuments((previous) =>
      previous.map((document) =>
        document.id === id
          ? { ...document, file: null }
          : document
      )
    );
  };

  const uploadedCount = documents.filter(
    (document) => document.file
  ).length;

  const handleSubmit = async () => {
    if (uploadedCount !== 4) {
      setMessage('Please upload all 4 required documents.');
      return;
    }

    try {
      const token = localStorage.getItem('mern_token');

      const formData = new FormData();
      if (!appointmentId) {
  setMessage('Appointment ID is missing.');
  return;
}

formData.append('appointment_id', appointmentId);

      const aadhaar = documents.find(
        (document) => document.id === 'aadhaar'
      )?.file;

      const photo = documents.find(
        (document) => document.id === 'photo'
      )?.file;

      const property = documents.find(
        (document) => document.id === 'property'
      )?.file;

      const saleDeed = documents.find(
        (document) => document.id === 'sale-deed'
      )?.file;

      if (!aadhaar || !photo || !property || !saleDeed) {
        setMessage('Please upload all 4 required documents.');
        return;
      }

      formData.append('aadhaar', aadhaar);
      formData.append('photo', photo);
      formData.append('property', property);
      formData.append('saleDeed', saleDeed);

      const API_BASE =
        import.meta.env.VITE_API_URL ||
        'https://deepslot-clean.onrender.com';

      const response = await fetch(
        `${API_BASE}/api/documents/upload`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const responseText = await response.text();

console.log('UPLOAD STATUS:', response.status);
console.log('UPLOAD RESPONSE:', responseText);

if (!response.ok) {
  throw new Error(
    `Upload failed (${response.status}): ${responseText.substring(0, 300)}`
  );
}

let data;

try {
  data = JSON.parse(responseText);
} catch {
  throw new Error(
    `Server returned non-JSON response: ${responseText.substring(0, 300)}`
  );
}

console.log('UPLOAD DATA:', data);

      setMessage('All documents uploaded successfully. Redirecting to payment...');

setTimeout(() => {
  window.location.href = `/payment/${appointmentId}`;
}, 1000);
    } catch (error: any) {
      console.error('DOCUMENT UPLOAD ERROR:', error);

      setMessage(
        error?.message || 'Failed to upload documents'
      );
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">
          Document Center
        </h1>
        <p className="text-secondary-500 mt-2">
          Upload all required documents for your appointment.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {documents.map((document) => (
          <div
            key={document.id}
            className="card p-6"
          >
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-lg bg-primary-100">
                {document.id === 'aadhaar' && (
                  <User className="w-6 h-6" />
                )}

                {document.id === 'photo' && (
                  <Image className="w-6 h-6" />
                )}

                {(document.id === 'property' ||
                  document.id === 'sale-deed') && (
                  <FileText className="w-6 h-6" />
                )}
              </div>

              <div className="flex-1">
                <h2 className="font-semibold text-lg">
                  {document.title}
                </h2>

                <p className="text-sm text-secondary-500 mb-4">
                  {document.description}
                </p>

                {document.file ? (
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="text-sm truncate">
                        {document.file.name}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeFile(document.id)
                      }
                      className="text-red-500"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-6 cursor-pointer hover:bg-secondary-50">
                    <Upload className="w-7 h-7 mb-2" />

                    <span className="text-sm font-medium">
                      Choose File
                    </span>

                    <span className="text-xs text-secondary-500 mt-1">
                      Maximum 10 MB
                    </span>

                    <input
                      type="file"
                      accept={document.accept}
                      className="hidden"
                      onChange={(event) =>
                        handleFileChange(
                          document.id,
                          event.target.files?.[0]
                        )
                      }
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <div className="flex justify-between text-sm mb-2">
          <span>Documents uploaded</span>
          <span>{uploadedCount}/4</span>
        </div>

        <div className="w-full bg-secondary-200 rounded-full h-2">
          <div
            className="bg-primary-600 h-2 rounded-full transition-all"
            style={{
              width: `${(uploadedCount / 4) * 100}%`,
            }}
          />
        </div>
      </div>

      {message && (
        <div className="mt-6 p-4 rounded-lg bg-secondary-100">
          {message}
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={uploadedCount !== 4}
        className="mt-6 w-full py-3 rounded-lg bg-primary-600 text-white font-medium disabled:opacity-50"
      >
        Submit Documents
      </button>
    </div>
  );
};

export default DocumentCenter;