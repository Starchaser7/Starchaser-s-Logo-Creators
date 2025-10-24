
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AspectRatio, Tab } from './types';
import { VIDEO_GENERATION_MESSAGES } from './constants';
import { generateLogos, generateVideo } from './services/geminiService';
import LoadingSpinner from './components/LoadingSpinner';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.HOME);
  const [activeTab, setActiveTab] = useState<Tab>('describe');

  const [description, setDescription] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [generatedLogos, setGeneratedLogos] = useState<string[]>([]);
  
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [animationPrompt, setAnimationPrompt] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState<string>('');

  const [isApiKeySelected, setIsApiKeySelected] = useState(false);
  const loadingIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
        setIsApiKeySelected(true);
      }
    };
    checkApiKey();
  }, []);

  const handleStartLoadingMessages = () => {
    setLoadingMessage(VIDEO_GENERATION_MESSAGES[0]);
    let messageIndex = 1;
    loadingIntervalRef.current = window.setInterval(() => {
      setLoadingMessage(VIDEO_GENERATION_MESSAGES[messageIndex % VIDEO_GENERATION_MESSAGES.length]);
      messageIndex++;
    }, 4000);
  };

  const handleStopLoadingMessages = () => {
    if (loadingIntervalRef.current) {
      clearInterval(loadingIntervalRef.current);
      loadingIntervalRef.current = null;
    }
  };
  
  const handleGenerateLogos = async () => {
    if (!description.trim()) {
      setError('Please enter a description for your logo.');
      return;
    }
    setError(null);
    setAppState(AppState.GENERATING_LOGOS);
    try {
      const logos = await generateLogos(description);
      setGeneratedLogos(logos);
      setAppState(AppState.SELECTING_LOGO);
    } catch (e: any) {
      setError(`Failed to generate logos: ${e.message}`);
      setAppState(AppState.HOME);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please upload a valid image file (PNG, JPG, etc.).');
        return;
      }
      setError(null);
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          const base64 = reader.result.split(',')[1];
          setSelectedImageBase64(base64);
          setAppState(AppState.ANIMATION_PROMPT);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectLogo = (logoDataUrl: string) => {
    const base64 = logoDataUrl.split(',')[1];
    setSelectedImageBase64(base64);
    setAppState(AppState.ANIMATION_PROMPT);
  };

  const handleGenerateVideo = async () => {
    if (!animationPrompt.trim()) {
      setError('Please enter a prompt to animate your logo.');
      return;
    }
    if (!selectedImageBase64) {
        setError('No image selected for animation.');
        return;
    }
    setError(null);
    
    if (!isApiKeySelected) {
        try {
            await window.aistudio.openSelectKey();
            setIsApiKeySelected(true); // Assume success after user interaction
        } catch (e) {
            setError("You must select an API key to generate a video.");
            return;
        }
    }
    
    setAppState(AppState.GENERATING_VIDEO);
    handleStartLoadingMessages();
    try {
      const videoUrl = await generateVideo(animationPrompt, selectedImageBase64, aspectRatio);
      setGeneratedVideoUrl(videoUrl);
      setAppState(AppState.VIDEO_READY);
    } catch (e: any) {
        let errorMessage = `Failed to generate video: ${e.message}`;
        if (e.message?.includes("Requested entity was not found")) {
            errorMessage = "API key is invalid. Please select a valid key and try again.";
            setIsApiKeySelected(false);
        }
        setError(errorMessage);
        setAppState(AppState.ANIMATION_PROMPT);
    } finally {
        handleStopLoadingMessages();
    }
  };

  const handleStartOver = () => {
    setAppState(AppState.HOME);
    setDescription('');
    setUploadedFile(null);
    setGeneratedLogos([]);
    setSelectedImageBase64(null);
    setAnimationPrompt('');
    setAspectRatio('16:9');
    setGeneratedVideoUrl(null);
    setError(null);
    setActiveTab('describe');
  };

  const renderContent = () => {
    switch (appState) {
      case AppState.HOME:
        return (
          <div className="w-full max-w-2xl mx-auto">
            <div className="mb-4 border-b border-gray-700">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    <button onClick={() => setActiveTab('describe')} className={`${activeTab === 'describe' ? 'border-indigo-400 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}>
                        1. Describe Logo
                    </button>
                    <button onClick={() => setActiveTab('upload')} className={`${activeTab === 'upload' ? 'border-indigo-400 text-indigo-400' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}>
                        1. Upload Image
                    </button>
                </nav>
            </div>
            {activeTab === 'describe' ? (
                <div>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g., a stylized 'A' with circuit board patterns for an AI company"
                    className="w-full p-4 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
                    rows={4}
                  />
                  <button
                    onClick={handleGenerateLogos}
                    className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition duration-300"
                  >
                    Generate Logos
                  </button>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-600 rounded-lg">
                    <label htmlFor="file-upload" className="cursor-pointer bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300">
                        Choose a File
                    </label>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/*" onChange={handleFileChange} />
                    {uploadedFile && <p className="mt-4 text-gray-400">Selected: {uploadedFile.name}</p>}
                </div>
            )}
          </div>
        );
      case AppState.GENERATING_LOGOS:
        return (
          <div className="flex flex-col items-center justify-center space-y-4">
            <LoadingSpinner />
            <p className="text-lg">Generating logo concepts...</p>
          </div>
        );
      case AppState.SELECTING_LOGO:
        return (
          <div className="w-full max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold mb-4 text-center">2. Select a Logo</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {generatedLogos.map((logo, index) => (
                <div key={index} onClick={() => handleSelectLogo(logo)} className="cursor-pointer bg-gray-800 rounded-lg p-2 hover:ring-2 hover:ring-indigo-500 transition duration-300">
                  <img src={logo} alt={`Generated Logo ${index + 1}`} className="w-full h-full object-contain rounded" />
                </div>
              ))}
            </div>
          </div>
        );
      case AppState.ANIMATION_PROMPT:
        return (
          <div className="w-full max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold mb-4 text-center">3. Animate Your Logo</h2>
            <div className="flex justify-center mb-6">
                <img src={`data:image/png;base64,${selectedImageBase64}`} alt="Selected Logo" className="w-48 h-48 object-contain rounded-lg bg-gray-800 p-2" />
            </div>
            <textarea
              value={animationPrompt}
              onChange={(e) => setAnimationPrompt(e.target.value)}
              placeholder="e.g., the logo slowly spins into view with a futuristic sparkle"
              className="w-full p-4 bg-gray-800 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
              rows={4}
            />
            <div className="mt-4">
                <h3 className="text-lg font-medium mb-2">Aspect Ratio</h3>
                <div className="flex space-x-4">
                    <button onClick={() => setAspectRatio('16:9')} className={`py-2 px-4 rounded-lg ${aspectRatio === '16:9' ? 'bg-indigo-600' : 'bg-gray-700 hover:bg-gray-600'}`}>16:9 (Landscape)</button>
                    <button onClick={() => setAspectRatio('9:16')} className={`py-2 px-4 rounded-lg ${aspectRatio === '9:16' ? 'bg-indigo-600' : 'bg-gray-700 hover:bg-gray-600'}`}>9:16 (Portrait)</button>
                </div>
            </div>
            {!isApiKeySelected && (
                 <p className="mt-4 text-sm text-yellow-400">
                    Video generation requires an API key. You will be prompted to select one. 
                    For more information on billing, please visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline">ai.google.dev/gemini-api/docs/billing</a>.
                </p>
            )}
            <button
              onClick={handleGenerateVideo}
              className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition duration-300 flex items-center justify-center"
            >
              Generate Animation
            </button>
          </div>
        );
      case AppState.GENERATING_VIDEO:
        return (
            <div className="fixed inset-0 bg-gray-900 bg-opacity-90 flex flex-col items-center justify-center z-50">
                <LoadingSpinner />
                <p className="text-xl mt-4 text-center px-4">{loadingMessage}</p>
            </div>
        );
      case AppState.VIDEO_READY:
        return (
          <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
            <h2 className="text-3xl font-bold mb-6 text-center">Your Animated Logo is Ready!</h2>
            <div className="w-full rounded-lg overflow-hidden shadow-2xl shadow-indigo-500/20">
                {generatedVideoUrl && <video src={generatedVideoUrl} controls autoPlay loop className={`w-full ${aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[9/16] max-h-[70vh]'}`}></video>}
            </div>
            <button
              onClick={handleStartOver}
              className="mt-8 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-lg transition duration-300"
            >
              Start Over
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 bg-gradient-to-b from-gray-900 to-gray-800 font-sans">
      <div className="w-full max-w-5xl mx-auto text-center">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500 mb-2">
          Logo Animator AI
        </h1>
        <p className="text-gray-400 text-lg mb-8">
          {appState < AppState.VIDEO_READY ? 'Bring your brand to life in three simple steps.' : 'AI-powered logo animation at your fingertips.'}
        </p>
      </div>

      <main className="w-full max-w-5xl p-6 sm:p-8 bg-gray-800/50 backdrop-blur-sm rounded-xl shadow-lg border border-gray-700">
        {error && (
          <div className="mb-4 p-3 bg-red-500/20 text-red-300 border border-red-500 rounded-lg">
            {error}
          </div>
        )}
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
