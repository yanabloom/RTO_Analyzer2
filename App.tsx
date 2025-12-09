import React, { useState, useEffect, useRef } from 'react';
import Papa from 'papaparse';
import {
  Truck, CheckCircle2, Upload, FileText, AlertCircle, ArrowRight,
  Loader2, Download, ShieldCheck, ShieldAlert, ShieldX, MapPin,
  MapPinOff, ExternalLink, Filter
} from 'lucide-react';
import { CsvRow, MappedColumns, AnalyzedOrder } from './types';
import { analyzeOrderWithGemini } from './geminiService';
import { normalizePaymentMethod } from './validationUtils';

// --- COMPONENT: UploadStep ---
interface UploadStepProps {
  onDataParsed: (data: CsvRow[], headers: string[]) => void;
}

const UploadStep: React.FC<UploadStepProps> = ({ onDataParsed }) => {
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      setError('Please upload a valid CSV file.');
      return;
    }

    setError(null);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.data && results.data.length > 0) {
          const headers = results.meta.fields || [];
          onDataParsed(results.data as CsvRow[], headers);
        } else {
          setError('The CSV file appears to be empty.');
        }
      },
      error: (err) => {
        setError(`Failed to parse CSV: ${err.message}`);
      }
    });
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-10 text-center">
        <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <Upload className="text-indigo-600" size={32} />
        </div>
        
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Upload Order CSV</h2>
        <p className="text-slate-500 mb-8">
          Upload your order export file. We support .csv files from Shopify, WooCommerce, and custom platforms.
        </p>

        <div className="relative group">
          <input
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 transition-colors group-hover:border-indigo-500 group-hover:bg-slate-50">
            <div className="flex flex-col items-center gap-3">
              <FileText className="text-slate-400" size={24} />
              <span className="text-sm font-medium text-slate-700">
                Click to browse or drag file here
              </span>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-lg flex items-center gap-3 text-red-700 text-sm text-left">
            <AlertCircle size={18} />
            {error}
          </div>
        )}
      </div>

      <div className="mt-6 text-center text-xs text-slate-400">
        Secure processing. Your data is processed locally and via secure Google Cloud APIs.
      </div>
    </div>
  );
};

// --- COMPONENT: MappingStep ---
interface MappingStepProps {
  headers: string[];
  onMappingComplete: (mapping: MappedColumns) => void;
}

const MappingStep: React.FC<MappingStepProps> = ({ headers, onMappingComplete }) => {
  const [mapping, setMapping] = useState<MappedColumns>({
    phone: '',
    address: '',
    city: '',
    pincode: '',
    amount: '',
    payment_method: '',
  });

  // Helper to auto-select if header matches common names
  useEffect(() => {
    const newMapping = { ...mapping };
    headers.forEach(h => {
      const lower = h.toLowerCase();
      if (lower.includes('phone') || lower.includes('mobile')) newMapping.phone = h;
      if (lower.includes('address') || lower.includes('street')) newMapping.address = h;
      if (lower.includes('city') || lower.includes('district')) newMapping.city = h;
      if (lower.includes('pin') || lower.includes('zip')) newMapping.pincode = h;
      if (lower.includes('total') || lower.includes('amount') || lower.includes('price')) newMapping.amount = h;
      if (lower.includes('method') || lower.includes('payment') || lower.includes('gateway')) newMapping.payment_method = h;
    });
    setMapping(newMapping);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [headers]);

  const handleChange = (field: keyof MappedColumns, value: string) => {
    setMapping(prev => ({ ...prev, [field]: value }));
  };

  const isComplete = Object.values(mapping).every(v => v !== '');

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <h2 className="text-xl font-bold text-slate-900 mb-6">Map Your Columns</h2>
        <p className="text-sm text-slate-500 mb-6">
          Match the columns from your CSV to the fields required for analysis.
        </p>

        <div className="space-y-4">
          {[
            { key: 'phone', label: 'Phone Number' },
            { key: 'address', label: 'Shipping Address (Line 1)' },
            { key: 'city', label: 'City' },
            { key: 'pincode', label: 'Pincode' },
            { key: 'amount', label: 'Order Total Amount' },
            { key: 'payment_method', label: 'Payment Method (COD/Prepaid)' },
          ].map((field) => (
            <div key={field.key} className="grid grid-cols-12 gap-4 items-center">
              <label className="col-span-4 text-sm font-medium text-slate-700">
                {field.label}
              </label>
              <div className="col-span-8">
                <select
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-slate-50"
                  value={mapping[field.key as keyof MappedColumns]}
                  onChange={(e) => handleChange(field.key as keyof MappedColumns, e.target.value)}
                >
                  <option value="">Select Column...</option>
                  {headers.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={() => onMappingComplete(mapping)}
            disabled={!isComplete}
            className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
          >
            Start Analysis <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

// --- COMPONENT: AnalysisStep ---
interface AnalysisStepProps {
  data: CsvRow[];
  mapping: MappedColumns;
  onAnalysisComplete: (results: AnalyzedOrder[]) => void;
}

const AnalysisStep: React.FC<AnalysisStepProps> = ({ data, mapping, onAnalysisComplete }) => {
  const [progress, setProgress] = useState(0);
  const [processedCount, setProcessedCount] = useState(0);
  const isProcessing = useRef(false);

  useEffect(() => {
    const processSequentially = async () => {
      if (isProcessing.current) return;
      isProcessing.current = true;

      const results: AnalyzedOrder[] = [];
      
      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const rowIndex = i;
        const phone = String(row[mapping.phone] || '');
        const address = String(row[mapping.address] || '');
        const city = String(row[mapping.city] || '');
        const pincode = String(row[mapping.pincode] || '');
        const amount = parseFloat(String(row[mapping.amount] || '0'));
        const paymentMethod = String(row[mapping.payment_method] || '');
        const isCod = normalizePaymentMethod(paymentMethod) === 'COD';

        // Construct full address for analysis and export
        const fullAddressStr = `${address}, ${city}, ${pincode}`;

        // Call API
        const analysis = await analyzeOrderWithGemini(address, city, pincode, phone, amount, isCod);

        results.push({
          id: `ORD-${rowIndex + 1}`,
          originalData: row,
          riskScore: analysis.risk_score,
          riskReason: analysis.risk_reason,
          isAddressValid: analysis.is_address_valid,
          recommendedAction: analysis.recommended_action as 'SHIP' | 'VERIFY' | 'CANCEL',
          mapLink: analysis.mapLink,
          fullAddress: fullAddressStr,
        });

        // Update progress state
        const currentCount = i + 1;
        setProcessedCount(currentCount);
        setProgress(Math.round((currentCount / data.length) * 100));

        // Strict 5-second delay between API calls to prevent 429 errors
        // Skip delay after the last item
        if (i < data.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
      }

      onAnalysisComplete(results);
    };

    processSequentially();
  }, [data, mapping, onAnalysisComplete]);

  return (
    <div className="w-full max-w-2xl mx-auto text-center py-12">
      <div className="mb-8 relative">
        <Loader2 className="animate-spin text-indigo-600 mx-auto" size={48} />
      </div>
      
      <h2 className="text-2xl font-bold text-slate-900 mb-2">TicketZero is Working on it...</h2>
      <p className="text-slate-500 mb-8">Validating addresses and calculating risk scores.</p>

      <div className="bg-slate-100 rounded-full h-4 w-full overflow-hidden mb-4">
        <div 
          className="bg-indigo-600 h-full transition-all duration-500 ease-out"
          style={{ width: `${Math.min(progress, 100)}%` }}
        ></div>
      </div>
      
      <div className="text-sm font-medium text-slate-600">
        Processing Row {Math.min(processedCount + 1, data.length)} of {data.length}...
      </div>
    </div>
  );
};

// --- COMPONENT: ResultsStep ---
interface ResultsStepProps {
  results: AnalyzedOrder[];
  onReset: () => void;
}

const ResultsStep: React.FC<ResultsStepProps> = ({ results, onReset }) => {
  const [filter, setFilter] = useState<'ALL' | 'HIGH' | 'SAFE'>('ALL');

  const filteredResults = results.filter(r => {
    if (filter === 'HIGH') return r.riskScore > 70;
    if (filter === 'SAFE') return r.riskScore <= 30;
    return true;
  });

  const handleExport = () => {
    const csvData = results.map(r => {
      // Construct a clickable Google Maps Search Link using the full address
      const encodedAddress = encodeURIComponent(r.fullAddress || '');
      const searchLink = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;

      // Combine original data with analysis results
      return {
        ...r.originalData, // 1. All Original Columns
        'RTO_Risk_Score': r.riskScore, // 2. New Column: RTO_Risk_Score
        'Risk_Reason': r.riskReason, // 3. New Column: Risk_Reason
        'Google_Maps_Link': searchLink // 4. New Column: Google_Maps_Link
      };
    });

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'verified_orders.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getRiskColor = (score: number) => {
    if (score <= 30) return 'text-green-600 bg-green-50 border-green-200';
    if (score <= 70) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Audit Results</h2>
          <p className="text-slate-500 text-sm">
            Analyzed {results.length} orders. Found {results.filter(r => r.riskScore > 70).length} high risk.
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={onReset}
            className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
          >
            New Audit
          </button>
          <button 
            onClick={handleExport}
            className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 flex items-center gap-2 shadow-sm"
          >
            <Download size={18} /> Download Verified CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
        <Filter size={16} className="text-slate-400" />
        <button 
          onClick={() => setFilter('ALL')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
            filter === 'ALL' ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          All Orders
        </button>
        <button 
          onClick={() => setFilter('HIGH')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
            filter === 'HIGH' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          High Risk (&gt;70)
        </button>
        <button 
          onClick={() => setFilter('SAFE')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
            filter === 'SAFE' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-white border-slate-200 text-slate-600'
          }`}
        >
          Safe To Ship
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
        <div className="overflow-x-auto custom-scrollbar flex-1">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold text-slate-700">Order ID</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Risk Score</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Map Verification</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Action</th>
                <th className="px-6 py-4 font-semibold text-slate-700">Issue / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredResults.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-900">{row.id}</td>
                  
                  <td className="px-6 py-4">
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getRiskColor(row.riskScore)}`}>
                      {row.riskScore} / 100
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    {row.isAddressValid ? (
                      <div className="flex items-center gap-1.5 text-emerald-600 font-medium">
                        <MapPin size={16} />
                        <span>Verified</span>
                        {row.mapLink && (
                          <a href={row.mapLink} target="_blank" rel="noopener noreferrer" className="ml-1 text-slate-400 hover:text-indigo-600">
                            <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-rose-500 font-medium">
                        <MapPinOff size={16} />
                        <span>Not Found</span>
                        {row.mapLink && (
                          <a href={row.mapLink} target="_blank" rel="noopener noreferrer" className="ml-1 text-slate-400 hover:text-indigo-600">
                            <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="px-6 py-4">
                    {row.recommendedAction === 'SHIP' && (
                      <span className="flex items-center gap-1 text-green-700 font-bold"><ShieldCheck size={16}/> SHIP</span>
                    )}
                    {row.recommendedAction === 'VERIFY' && (
                      <span className="flex items-center gap-1 text-amber-700 font-bold"><ShieldAlert size={16}/> VERIFY</span>
                    )}
                    {row.recommendedAction === 'CANCEL' && (
                      <span className="flex items-center gap-1 text-red-700 font-bold"><ShieldX size={16}/> CANCEL</span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={row.riskReason}>
                    {row.riskReason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---
enum WizardStep {
  UPLOAD = 1,
  MAPPING = 2,
  ANALYSIS = 3,
  RESULTS = 4
}

const App: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<WizardStep>(WizardStep.UPLOAD);
  const [csvData, setCsvData] = useState<CsvRow[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<MappedColumns | null>(null);
  const [results, setResults] = useState<AnalyzedOrder[]>([]);

  const handleDataParsed = (data: CsvRow[], headers: string[]) => {
    setCsvData(data);
    setHeaders(headers);
    setCurrentStep(WizardStep.MAPPING);
  };

  const handleMappingComplete = (map: MappedColumns) => {
    setMapping(map);
    setCurrentStep(WizardStep.ANALYSIS);
  };

  const handleAnalysisComplete = (analyzedData: AnalyzedOrder[]) => {
    setResults(analyzedData);
    setCurrentStep(WizardStep.RESULTS);
  };

  const handleReset = () => {
    setCsvData([]);
    setHeaders([]);
    setMapping(null);
    setResults([]);
    setCurrentStep(WizardStep.UPLOAD);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Truck className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">TicketZero Verify</h1>
              <p className="text-xs text-slate-500 font-medium">Bulk RTO Risk Auditor</p>
            </div>
          </div>
          
          {/* Progress Stepper */}
          {currentStep !== WizardStep.RESULTS && (
            <div className="hidden md:flex items-center gap-2">
              {[1, 2, 3].map((step) => (
                <div key={step} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                    step === currentStep ? 'bg-indigo-600 text-white' : 
                    step < currentStep ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-500'
                  }`}>
                    {step < currentStep ? <CheckCircle2 size={16} /> : step}
                  </div>
                  {step < 3 && (
                    <div className={`w-12 h-1 mx-2 rounded-full ${step < currentStep ? 'bg-green-500' : 'bg-slate-200'}`} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col">
        {currentStep === WizardStep.UPLOAD && (
          <UploadStep onDataParsed={handleDataParsed} />
        )}

        {currentStep === WizardStep.MAPPING && (
          <MappingStep headers={headers} onMappingComplete={handleMappingComplete} />
        )}

        {currentStep === WizardStep.ANALYSIS && mapping && (
          <AnalysisStep 
            data={csvData} 
            mapping={mapping} 
            onAnalysisComplete={handleAnalysisComplete} 
          />
        )}

        {currentStep === WizardStep.RESULTS && (
          <ResultsStep results={results} onReset={handleReset} />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-slate-400">
          TicketZero &copy; 2025
        </div>
      </footer>
    </div>
  );
};

export default App;