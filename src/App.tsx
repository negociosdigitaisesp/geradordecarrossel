import React, { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { toPng } from 'html-to-image';
import { Loader2, Plus, Download, ChevronLeft, ChevronRight, Trash2, LayoutTemplate, Wand2, Image as ImageIcon, Zap, ArrowRight } from 'lucide-react';
import { UIScreenshot } from './components/UIScreenshot';

interface SlideData {
  type: 'cover' | 'text' | 'step_print' | 'impact' | 'cta';
  above: string;
  title: string;
  highlight: string;
  sub: string;
  loop: string;
  decorativeElement: string;
  uiScreenshotType: string;
  uiScreenshotData: any;
}

interface DesignData {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  secondaryTextColor: string;
  uiBackgroundColor: string;
  fontDisplay: string;
  fontBody: string;
  fontAnnotation: string;
  style: string;
}

interface CarouselData {
  id: string;
  theme: string;
  createdAt: number;
  design: DesignData;
  title: string;
  subtitle: string;
  slides: SlideData[];
}

const getDecorativeSVG = (description: string): string => {
  if (description.includes('bar chart')) return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.15"><rect x="20" y="100" width="20" height="60"/><rect x="50" y="80" width="20" height="80"/><rect x="80" y="60" width="20" height="100"/><rect x="110" y="90" width="20" height="70"/><rect x="140" y="70" width="20" height="90"/></svg>`;
  if (description.includes('arrow') || description.includes('diagonal')) return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.12"><path d="M20 160L160 20M100 20H160V80"/></svg>`;
  if (description.includes('lightning') || description.includes('bolt')) return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.12"><path d="M90 20L60 100H120L90 160"/></svg>`;
  if (description.includes('circular') || description.includes('nodes')) return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.12"><circle cx="90" cy="50" r="20"/><circle cx="50" cy="130" r="20"/><circle cx="130" cy="130" r="20"/><path d="M90 70L50 110M90 70L130 110M50 130H110"/></svg>`;
  if (description.includes('quote') || description.includes('aspas')) return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.12"><path d="M40 80C40 50 60 40 80 40C100 40 100 60 100 80C100 100 80 120 60 120M120 80C120 50 140 40 160 40C180 40 180 60 180 80C180 100 160 120 140 120"/></svg>`;
  if (description.includes('graph') || description.includes('line chart')) return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.12"><path d="M20 140C50 140 70 60 90 100C110 140 130 40 160 40"/></svg>`;
  if (description.includes('star') || description.includes('asterisk')) return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.12"><path d="M90 20V160M20 90H160M40 40L140 140M40 140L140 40"/></svg>`;
  if (description.includes('check')) return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.12"><path d="M40 90L80 130L140 50"/></svg>`;
  return `<svg width="180" height="180" viewBox="0 0 180 180" fill="none" stroke="#1E90FF" stroke-width="2" opacity="0.12"><path d="M20 60H160M20 90H160M20 120H160"/></svg>`;
};

export default function App() {
  const [history, setHistory] = useState<CarouselData[]>([]);
  const [activeCarousel, setActiveCarousel] = useState<CarouselData | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const [themeInput, setThemeInput] = useState('');
  const [copyInput, setCopyInput] = useState('');
  const [inputType, setInputType] = useState<'theme' | 'copy'>('theme');
  const [hctiUserId, setHctiUserId] = useState(process.env.HCTI_USER_ID || '');
  const [hctiApiKey, setHctiApiKey] = useState(process.env.HCTI_API_KEY || '');
  const [copyStructure, setCopyStructure] = useState('hormozi');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem('carouselHistory');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setHistory(parsed);
        if (parsed.length > 0) {
          setActiveCarousel(parsed[0]);
        }
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }
  }, []);

  // Save history on change
  useEffect(() => {
    localStorage.setItem('carouselHistory', JSON.stringify(history));
  }, [history]);

  // Dynamically load fonts for active carousel
  useEffect(() => {
    if (activeCarousel) {
      const { fontDisplay, fontBody } = activeCarousel.design;
      const linkId = 'dynamic-carousel-fonts';
      let link = document.getElementById(linkId) as HTMLLinkElement;
      
      if (!link) {
        link = document.createElement('link');
        link.id = linkId;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }
      
      const familyDisplay = fontDisplay.replace(/ /g, '+');
      const familyBody = fontBody.replace(/ /g, '+');
      link.href = `https://fonts.googleapis.com/css2?family=${familyDisplay}:wght@400;700;900&family=${familyBody}:wght@300;400;500;600;700&display=swap`;
    }
  }, [activeCarousel]);

  const generateCarousel = async () => {
    if (inputType === 'theme' && !themeInput.trim()) {
      alert('Por favor, digite um tema.');
      return;
    }
    if (inputType === 'copy' && !copyInput.trim()) {
      alert('Por favor, cole a copy completa do carrossel.');
      return;
    }
    if (!hctiUserId.trim() || !hctiApiKey.trim()) {
      alert('Por favor, insira seu HCTI User ID e API Key.');
      return;
    }

    setIsGenerating(true);
    setLoadingStatus('Analisando e estruturando conteúdo (Gemini)...');

    try {
      // 1. Call Gemini
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const STYLE_PRESETS = {
        tech_creator: {
          name: "Tech Creator",
          
          // ─── DESIGN SYSTEM ───────────────────────────────────────────
          design: {
            primaryColor:     "#FFFFFF",
            accentColor:      "#1E90FF",
            backgroundColor:  "#000000",
            textColor:        "#FFFFFF",
            secondaryTextColor: "rgba(255, 255, 255, 0.75)",
            uiBackgroundColor: "#0C1220",
            fontDisplay:      "Inter",
            fontBody:         "Inter",
            fontAnnotation:   "Inter",
            style:            "dark"
          },

          // ─── INSTRUÇÃO INJETADA NO SYSTEM PROMPT DO GEMINI ───────────
          geminiSystemInstruction: `
            You are an expert tech creator and copywriter for Instagram/LinkedIn.
            Your goal is to create high-converting, highly educational carousels 
            using the "Tech Creator" design system.

            SLIDE TYPES AVAILABLE:
            - 'cover': The hook. Needs a strong headline and subtitle. Requires an image_search_query.
            - 'step_image': For step-by-step tutorials. Requires an image_search_query.
            - 'tweet': For social proof, quotes, or text-heavy explanations. Requires tweet_author and tweet_handle.
            - 'cta': The final call to action.

            COPY RULES:
            - Language: MUST match the language of the user's prompt (e.g., Portuguese).
            - Tone: Direct, authoritative, educational.
            - 'headline': For 'cover' it's the main title. For 'step_image' it's the action (e.g., "Configure o Webhook"). For 'tweet' it's the main point. For 'cta' it's the final command.
            - 'description': The body text. Keep it concise but valuable.
            - 'image_search_query': A highly detailed English prompt for an AI image generator (Flux/Midjourney). 
               - If type is 'cover': Make it abstract, dark, cinematic, pure black background #000000, high contrast, 8K. NO text, NO UI elements. (e.g., "Dark cinematic lighting, abstract neural network glowing in blue, pure black background, 8K").
               - If type is 'step_image': Make it a specific UI mockup or screen relevant to the step. MUST be in dark mode. (e.g., "ChatGPT web interface in dark mode, clean UI, high resolution", "VS Code editor with python script, dark theme", "Zapier automation workflow screen dark mode").
            - 'tweet_author': Name of the author (e.g., "Tech Creator").
            - 'tweet_handle': Handle of the author (e.g., "@techcreator").
          `
        }
      };

      const preset = STYLE_PRESETS.tech_creator;

      const schema = {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          slides: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, description: "Must be one of: 'cover', 'text', 'step_print', 'impact', 'cta'" },
                above: { type: Type.STRING },
                title: { type: Type.STRING },
                highlight: { type: Type.STRING },
                sub: { type: Type.STRING },
                loop: { type: Type.STRING },
                decorativeElement: { type: Type.STRING },
                uiScreenshotType: { type: Type.STRING },
                uiScreenshotData: { type: Type.OBJECT }
              },
              required: ["type", "above", "title", "highlight", "sub", "loop", "decorativeElement", "uiScreenshotType", "uiScreenshotData"]
            }
          }
        },
        required: ["title", "subtitle", "slides"]
      };

      let prompt = "";
      
      if (inputType === 'theme') {
        let copyInstructions = "";
        if (copyStructure === 'hormozi') {
          copyInstructions = `Create a 6-slide carousel following the Alex Hormozi framework ($100M Offers) adapted for Instagram/LinkedIn.
          Slide 1: Hook/Pain. Slide 2: Amplify problem. Slide 3: Shocking solution. Slide 4: The Method. Slide 5: Personal Proof. Slide 6: CTA.`;
        } else if (copyStructure === 'cello') {
          copyInstructions = `Create a 6-slide carousel following the 'Cello.ia' framework adapted for Instagram/LinkedIn.
          Slide 1: THE HOOK (Impossible result + Immediate proof + Curiosity. e.g., "I created 30 posts in 4 minutes without opening Canva").
          Slide 2: STEP 01 (Kill the objection "It must be complicated to start" - show it only needs clarity).
          Slide 3: STEP 02 (Kill the objection "I don't know what to write" - give a ready-to-use prompt/template).
          Slide 4: STEP 03 (Kill the objection "How do I organize this?" - show the process in 3 simple actions).
          Slide 5: DESIRE EXPANSION (Show that this solves much more than they thought, e.g., "This replaces Canva for 95% of cases").
          Slide 6: THE CTA (Diminish what was delivered "This is just the tip of the iceberg" + Specific Keyword for automation + Clear list of what they get).`;
        } else if (copyStructure === 'luiz') {
          copyInstructions = `Create a 6-slide carousel following the 'Luiz Copy' (PAIS Framework: Problem, Amplification, Illusion, Solution) adapted for Instagram/LinkedIn.
          Slide 1: HEADLINE/HOOK (Counter-intuitive statement or strong result. e.g., "Stop doing [common practice]" or "How I achieved [result]").
          Slide 2: PROBLEM (Connect the hook to the user's pain/lack of results).
          Slide 3: AMPLIFICATION (Make the problem worse, show the consequences of ignoring it, e.g., losing money/time, fighting the algorithm).
          Slide 4: ILLUSION (Point out the false solutions or what the "gurus" teach that doesn't work anymore).
          Slide 5: SOLUTION (Introduce a better, simpler path without giving away the whole method).
          Slide 6: CTA (Call to action asking to comment a specific KEYWORD to get the full step-by-step/setup via DM).`;
        } else if (copyStructure === 'viral') {
          copyInstructions = `Create an 8-slide carousel following the 'Viral' framework adapted for Instagram/LinkedIn.
          Slide 1: THE HOOK (Specific number, contradiction, direct promise, or shock. Never give the answer here, just raise curiosity).
          Slide 2: AMPLIFIED PROBLEM 1 (Show the pain is real, max 2 lines, e.g., "Most people waste hours doing this wrong").
          Slide 3: AMPLIFIED PROBLEM 2 (Concrete data or relatable situation, e.g., "With these shortcuts, I reduced my time by 70%").
          Slide 4: THE VALUE 1 (Step 1, list item 1, or comparison. Keep text under 20%).
          Slide 5: THE VALUE 2 (Step 2, list item 2, or comparison. Keep text under 20%).
          Slide 6: THE VALUE 3 (Step 3, list item 3, or comparison. Keep text under 20%).
          Slide 7: THE TURN (A provocative summary phrase that works as an isolated screenshot/share, e.g., "Coding is now describing. Who doesn't learn this will be left behind").
          Slide 8: TRIPLE CTA (1. Save for later, 2. Share with someone, 3. Comment a specific KEYWORD for DM automation).`;
        }

        prompt = `
          ${preset.geminiSystemInstruction}

          The user wants a carousel about: '${themeInput}'.
          ${copyInstructions}

          Return the response strictly in JSON format matching the schema.
        `;
      } else {
        prompt = `
          ${preset.geminiSystemInstruction}

          The user has provided the complete copy for a carousel:
          '''${copyInput}'''
          
          Your task is to format this exact copy into the JSON schema. Break it down into logical slides as provided by the user. 
          For each slide, extract or adapt the content to fit the required fields.
          Ensure you use the correct 'type' ('cover', 'step_image', 'tweet', 'cta').

          Keep the core message of the user's copy exactly as provided, but structure it to fit this design system.
          Make sure to generate a highly descriptive 'image_search_query' for 'cover' and 'step_image' slides based on the context.

          Return the response strictly in JSON format matching the schema.
        `;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature: 0.7
        }
      });

      if (!response.text) throw new Error("No response from Gemini");
      
      const generatedData = JSON.parse(response.text);
      const newCarousel: CarouselData = {
        id: Date.now().toString(),
        theme: themeInput || 'Copy Personalizada',
        createdAt: Date.now(),
        design: preset.design,
        title: generatedData.title || '',
        subtitle: generatedData.subtitle || '',
        slides: generatedData.slides
      };

      // 2. No image generation needed anymore, using decorative elements and UI mockups

      // 3. Save and set active
      setHistory(prev => [newCarousel, ...prev]);
      setActiveCarousel(newCarousel);
      setCurrentSlide(0);
      setThemeInput('');
      
    } catch (err) {
      console.error(err);
      alert('Ocorreu um erro ao gerar o carrossel. Verifique o console.');
    } finally {
      setIsGenerating(false);
      setLoadingStatus('');
    }
  };

  const deleteCarousel = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este carrossel?')) {
      const newHistory = history.filter(c => c.id !== id);
      setHistory(newHistory);
      if (activeCarousel?.id === id) {
        setActiveCarousel(newHistory.length > 0 ? newHistory[0] : null);
      }
    }
  };

  const downloadAllPNG = async () => {
    if (!activeCarousel || !hctiUserId || !hctiApiKey) {
      alert('Certifique-se de ter um carrossel ativo e as credenciais HCTI preenchidas.');
      return;
    }
    setIsDownloading(true);
    
    // Get all styles from the document to send to HCTI
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(el => {
        if (el.tagName === 'STYLE') return el.innerHTML;
        return ''; // We'll handle external links separately if needed, but HCTI can fetch them if they are in the HTML
      })
      .join('\n');

    // Add specific carousel styles that might be missing or dynamic
    const customStyles = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
      body { margin: 0; padding: 0; background: ${activeCarousel.design.backgroundColor}; }
      .carousel-slide-container {
        width: 1080px;
        height: 1080px;
        position: relative;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        background: linear-gradient(to bottom, #000000, #050A15);
        color: #FFFFFF;
        font-family: 'Inter', sans-serif;
      }
      /* Include other necessary styles from index.css */
      .mold-cover { display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 80px; height: 100%; position: relative; }
      .mold-cover .bg-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center; opacity: 0.6; z-index: 0; }
      .mold-cover .bg-overlay { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,0.2), #050A15); z-index: 1; }
      .mold-cover .content { position: relative; z-index: 10; }
      .mold-cover h1 { font-size: 90px; line-height: 1.1; font-weight: 700; margin-bottom: 30px; letter-spacing: -2px; }
      .mold-cover p { font-size: 36px; color: rgba(255, 255, 255, 0.75); font-weight: 400; }
      .mold-step-image { display: flex; flex-direction: column; padding: 80px; height: 100%; background: #000000; }
      .step-header { margin-bottom: 40px; }
      .step-badge { display: inline-block; color: #1E90FF; font-size: 24px; font-weight: 600; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 2px; text-shadow: 0 0 10px rgba(30, 144, 255, 0.5); }
      .step-title { font-size: 64px; font-family: 'Inter', sans-serif; font-weight: 700; margin-bottom: 20px; line-height: 1.1; }
      .step-desc { font-size: 32px; color: rgba(255, 255, 255, 0.75); line-height: 1.5; }
      .macos-browser-mockup { background: #0C1220; border-radius: 16px; border: 1px solid rgba(30, 144, 255, 0.2); overflow: hidden; box-shadow: 0 30px 60px rgba(0,0,0,0.8), 0 0 20px rgba(30, 144, 255, 0.1); margin-top: auto; flex: 1; display: flex; flex-direction: column; }
      .browser-header { height: 40px; display: flex; align-items: center; padding-left: 20px; background: #050A15; border-bottom: 1px solid rgba(255,255,255,0.05); }
      .dots span { width: 14px; height: 14px; border-radius: 50%; margin-right: 10px; display: inline-block; }
      .dots .red { background: #FF5F56; }
      .dots .yellow { background: #FFBD2E; }
      .dots .green { background: #27C93F; }
      .browser-content { flex: 1; background-size: cover; background-position: top center; background-color: #000; }
      .mold-insight { display: flex; flex-direction: column; justify-content: center; align-items: flex-end; padding: 100px; height: 100%; background: radial-gradient(circle at center, #1a1f2e 0%, #000000 100%); position: relative; text-align: right; }
      .insight-content { max-width: 800px; z-index: 10; display: flex; flex-direction: column; align-items: flex-end; }
      .insight-body { font-size: 64px; line-height: 1.2; color: #FFFFFF; font-weight: 800; letter-spacing: -1px; }
      .insight-accent { width: 100px; height: 8px; background: #1E90FF; margin: 0 0 40px auto; border-radius: 4px; }
      .insight-image-container { width: 100%; max-width: 800px; margin-top: 40px; border-radius: 16px; overflow: hidden; border: 1px solid rgba(30, 144, 255, 0.2); }
      .mold-cta { display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 80px; height: 100%; background: #000000; }
      .mold-cta h2 { font-size: 80px; font-family: 'Inter', sans-serif; font-weight: 700; margin-bottom: 40px; }
      .mold-cta p { font-size: 36px; color: rgba(255, 255, 255, 0.75); }
      .mold-cta .cta-box { background: #0C1220; border: 2px solid #1E90FF; border-radius: 24px; padding: 60px 80px; margin-top: 60px; box-shadow: 0 0 30px rgba(30, 144, 255, 0.2); }
      .mold-cta .cta-text { font-size: 54px; color: #1E90FF; font-weight: 700; text-shadow: 0 0 10px rgba(30, 144, 255, 0.5); }
      .carousel-footer-tech { position: absolute; bottom: 40px; width: 100%; text-align: center; font-size: 24px; color: rgba(255, 255, 255, 0.75); font-weight: 400; z-index: 10; }
      .swipe-indicator { position: absolute; right: 40px; bottom: 40px; display: flex; align-items: center; gap: 10px; color: rgba(255, 255, 255, 0.75); font-size: 24px; z-index: 10; }
    `;

    for (let i = 0; i < activeCarousel.slides.length; i++) {
      setCurrentSlide(i);
      // Wait for React to render the slide
      await new Promise(r => setTimeout(r, 300)); 
      
      try {
        const slideEl = document.getElementById(`carousel-slide-capture`);
        if (slideEl) {
          // Clone the element to clean up any React-specific attributes if needed, 
          // but usually innerHTML is fine for HCTI
          const html = slideEl.outerHTML;
          
          const res = await fetch("https://hcti.io/v1/image", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Basic " + btoa(`${hctiUserId}:${hctiApiKey}`)
            },
            body: JSON.stringify({
              html: html,
              css: styles + customStyles,
              google_fonts: activeCarousel.design.fontDisplay + "|" + activeCarousel.design.fontBody,
              viewport_width: 1080,
              viewport_height: 1080,
              device_scale_factor: 2 // High resolution as requested
            })
          });

          if (res.ok) {
            const data = await res.json();
            const imageUrl = data.url;
            
            const link = document.createElement("a");
            link.download = `slide-${i + 1}-${activeCarousel.theme.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.png`;
            link.href = imageUrl;
            // Since it's an external URL, we might need to fetch it first to trigger download or just open in new tab
            // Better to fetch and convert to blob for direct download
            const imgRes = await fetch(imageUrl);
            const blob = await imgRes.blob();
            const blobUrl = URL.createObjectURL(blob);
            link.href = blobUrl;
            link.click();
            URL.revokeObjectURL(blobUrl);
          } else {
            const errData = await res.json();
            console.error("HCTI Error:", errData);
            alert(`Erro no HCTI (Slide ${i+1}): ${errData.error || 'Erro desconhecido'}`);
          }
        }
      } catch (err) {
        console.error("Erro ao exportar slide " + i, err);
      }
      await new Promise(r => setTimeout(r, 200));
    }
    
    setCurrentSlide(0);
    setIsDownloading(false);
  };

  return (
    <div className="flex h-screen bg-neutral-950 text-white font-sans overflow-hidden">
      
      {/* SIDEBAR */}
      <div className="w-80 bg-neutral-900 border-r border-neutral-800 flex flex-col">
        <div className="p-6 border-b border-neutral-800">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <LayoutTemplate className="w-6 h-6 text-blue-500" />
            Carousel Architect
          </h1>
          <p className="text-xs text-neutral-400 mt-1">Gerador Multi-Agente v4.0</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <h2 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-4">Histórico Salvo</h2>
          
          {history.length === 0 ? (
            <div className="text-center p-6 text-neutral-500 text-sm border border-dashed border-neutral-700 rounded-lg">
              Nenhum carrossel gerado ainda.
            </div>
          ) : (
            history.map(item => (
              <div 
                key={item.id}
                onClick={() => { setActiveCarousel(item); setCurrentSlide(0); }}
                className={`p-3 rounded-lg cursor-pointer transition-colors group relative ${activeCarousel?.id === item.id ? 'bg-blue-900/30 border border-blue-500/50' : 'bg-neutral-800/50 hover:bg-neutral-800 border border-transparent'}`}
              >
                <h3 className="font-medium text-sm truncate pr-8">{item.theme}</h3>
                <p className="text-xs text-neutral-500 mt-1">
                  {new Date(item.createdAt).toLocaleDateString()} • {item.slides.length} slides
                </p>
                <button 
                  onClick={(e) => { e.stopPropagation(); deleteCarousel(item.id); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-700 rounded-md transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col">
        
        {/* TOP BAR - GENERATOR */}
        <div className="bg-neutral-900/50 border-b border-neutral-800 p-6">
          <div className="max-w-4xl mx-auto space-y-4">
            
            <div className="flex justify-between items-center">
              <div className="flex bg-neutral-950 p-1 rounded-lg w-fit border border-neutral-800">
                <button 
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${inputType === 'theme' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-400 hover:text-white'}`}
                  onClick={() => setInputType('theme')}
                >
                  Gerar por Tema
                </button>
                <button 
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${inputType === 'copy' ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-400 hover:text-white'}`}
                  onClick={() => setInputType('copy')}
                >
                  Colar Copy Completa
                </button>
              </div>
              <div className="flex gap-4 w-full">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-neutral-400 mb-1">HCTI User ID</label>
                  <input 
                    type="text" 
                    value={hctiUserId}
                    onChange={e => setHctiUserId(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    disabled={isGenerating}
                    placeholder="User ID"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-neutral-400 mb-1">HCTI API Key</label>
                  <input 
                    type="password" 
                    value={hctiApiKey}
                    onChange={e => setHctiApiKey(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    disabled={isGenerating}
                    placeholder="API Key"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-end gap-4">
              {inputType === 'theme' ? (
                <>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-neutral-400 mb-1">Tema do Novo Carrossel</label>
                    <input 
                      type="text" 
                      value={themeInput}
                      onChange={e => setThemeInput(e.target.value)}
                      placeholder="Ex: Como precificar serviços de design, IA para advogados..."
                      className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      disabled={isGenerating}
                    />
                  </div>
                  <div className="w-64">
                    <label className="block text-xs font-medium text-neutral-400 mb-1">Estrutura de Copy</label>
                    <select 
                      value={copyStructure}
                      onChange={e => setCopyStructure(e.target.value)}
                      className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                      disabled={isGenerating}
                    >
                      <option value="hormozi">Alex Hormozi ($100M Offers)</option>
                      <option value="cello">Cello.ia (Passo a Passo + Automação)</option>
                      <option value="luiz">Luiz Copy (Estrutura PAIS)</option>
                      <option value="viral">Viral (8 Slides - Gancho, Valor, Virada, CTA)</option>
                    </select>
                  </div>
                </>
              ) : (
                <div className="flex-1">
                  <label className="block text-xs font-medium text-neutral-400 mb-1">Copy Completa do Carrossel</label>
                  <textarea 
                    value={copyInput}
                    onChange={e => setCopyInput(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all min-h-[44px] max-h-[200px] resize-y"
                    placeholder="Cole aqui o texto completo dos slides..."
                    disabled={isGenerating}
                  />
                </div>
              )}
            </div>
            
            <div className="flex items-center justify-between">
              <div className="text-sm text-blue-400 flex items-center gap-2 h-6">
                {isGenerating && (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {loadingStatus}
                  </>
                )}
              </div>
              <button 
                onClick={generateCarousel}
                disabled={isGenerating || (inputType === 'theme' ? !themeInput.trim() : !copyInput.trim())}
                className="bg-blue-600 hover:bg-blue-500 disabled:bg-neutral-700 disabled:text-neutral-500 text-white px-6 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
              >
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                Gerar Carrossel
              </button>
            </div>
          </div>
        </div>

        {/* PREVIEW AREA */}
        <div className="flex-1 overflow-y-auto p-8 flex flex-col items-center justify-center bg-neutral-950">
          
          {!activeCarousel && !isGenerating && (
            <div className="text-center text-neutral-500 max-w-md">
              <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-20" />
              <h2 className="text-lg font-medium text-neutral-300 mb-2">Nenhum carrossel selecionado</h2>
              <p className="text-sm">Digite um tema acima e clique em "Gerar Carrossel" para criar seu primeiro conteúdo automatizado.</p>
            </div>
          )}

          {activeCarousel && (
            <div className="w-full max-w-[1080px] flex flex-col items-center">
              
              {/* CONTROLS */}
              <div className="flex items-center justify-between w-full mb-6 bg-neutral-900 p-4 rounded-xl border border-neutral-800">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setCurrentSlide(s => s > 0 ? s - 1 : activeCarousel.slides.length - 1)}
                    className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="text-sm font-medium w-16 text-center">
                    {currentSlide + 1} / {activeCarousel.slides.length}
                  </span>
                  <button 
                    onClick={() => setCurrentSlide(s => s < activeCarousel.slides.length - 1 ? s + 1 : 0)}
                    className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="text-sm font-medium text-neutral-400">
                  Tema: <span className="text-white">{activeCarousel.theme}</span>
                </div>

                <button 
                  onClick={downloadAllPNG}
                  disabled={isDownloading}
                  className="bg-white text-black hover:bg-neutral-200 disabled:bg-neutral-700 disabled:text-neutral-500 px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
                >
                  {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {isDownloading ? 'Exportando...' : 'Baixar PNGs'}
                </button>
              </div>

              {/* CAROUSEL RENDERER */}
              <div 
                id="carousel-scale-wrapper"
                className="relative shadow-2xl shadow-black/50 ring-1 ring-white/10"
                style={{ width: '1080px', height: '1080px', transform: 'scale(0.65)', transformOrigin: 'top center', marginBottom: '-350px' }}
              >
                {/* We use a specific ID for html2canvas to target */}
                <div 
                  id="carousel-slide-capture"
                  className="carousel-slide-container"
                  style={{
                    '--cor-primaria': activeCarousel.design.primaryColor,
                    '--cor-acento': activeCarousel.design.accentColor,
                    '--cor-fundo': activeCarousel.design.backgroundColor,
                    '--cor-texto': activeCarousel.design.textColor,
                    '--fonte-display': `"${activeCarousel.design.fontDisplay}", serif`,
                    '--fonte-body': `"${activeCarousel.design.fontBody}", sans-serif`,
                  } as React.CSSProperties}
                >
                  {activeCarousel.slides[currentSlide].type === 'cover' && (
                    <div className="mold-cover">
                      <div dangerouslySetInnerHTML={{ __html: getDecorativeSVG(activeCarousel.slides[currentSlide].decorativeElement) }} className="absolute top-10 right-10 opacity-15" />
                      <div className="content">
                        <div className="text-[#1E90FF] font-semibold tracking-[4px] uppercase text-sm mb-4">{activeCarousel.slides[currentSlide].above}</div>
                        <h1 className="text-8xl font-bold text-white mb-6 relative">
                          {activeCarousel.slides[currentSlide].title}
                          <svg className="sketch-underline" viewBox="0 0 200 20">
                            <path d="M10 15 C 50 5, 150 5, 190 15" />
                          </svg>
                        </h1>
                        <div className="bg-[#1E90FF] inline-block px-4 py-2 rounded -rotate-2 mb-6 text-white font-bold text-4xl">{activeCarousel.slides[currentSlide].highlight}</div>
                        <p className="text-2xl text-white/70">{activeCarousel.slides[currentSlide].sub}</p>
                      </div>
                    </div>
                  )}

                  {activeCarousel.slides[currentSlide].type === 'text' && (
                    <div className="mold-text">
                      <div className="w-16 h-1 bg-[#1E90FF] mb-8" />
                      <p className="text-3xl text-white/85 max-w-[80%]">{activeCarousel.slides[currentSlide].sub}</p>
                    </div>
                  )}

                  {activeCarousel.slides[currentSlide].type === 'step_print' && (
                    <div className="mold-step-print">
                      <div className="mb-8">
                        <div className="text-[#1E90FF] font-bold tracking-[4px] uppercase text-xs mb-2">{activeCarousel.slides[currentSlide].above}</div>
                        <h2 className="text-5xl font-bold text-white mb-4">{activeCarousel.slides[currentSlide].title}</h2>
                        <p className="text-xl text-white/70">{activeCarousel.slides[currentSlide].sub}</p>
                      </div>
                      <div className="bg-[#111827] rounded-2xl border border-white/8 p-4 shadow-2xl mt-auto relative">
                        <UIScreenshot type={activeCarousel.slides[currentSlide].uiScreenshotType} data={activeCarousel.slides[currentSlide].uiScreenshotData} />
                        <svg className="pencil-sketch absolute -top-10 -left-10 w-20 h-20" viewBox="0 0 100 100">
                          <path d="M10 90 L90 10 M70 10 H90 V30" />
                        </svg>
                      </div>
                    </div>
                  )}

                  {activeCarousel.slides[currentSlide].type === 'impact' && (
                    <div className="mold-impact">
                      <div className="w-16 h-1 bg-[#1E90FF] mb-8" />
                      <p className="text-4xl text-white/85 max-w-[80%] font-medium">{activeCarousel.slides[currentSlide].sub}</p>
                    </div>
                  )}

                  {activeCarousel.slides[currentSlide].type === 'cta' && (
                    <div className="mold-cta">
                      <h2 className="text-6xl font-bold text-white mb-8">{activeCarousel.slides[currentSlide].title}</h2>
                      <p className="text-2xl text-white/70 mb-12">{activeCarousel.slides[currentSlide].sub}</p>
                      <div className="bg-[#1E90FF] text-white font-bold text-lg px-12 py-5 rounded-lg shadow-[0_0_24px_rgba(30,144,255,0.4)]">
                        {activeCarousel.slides[currentSlide].highlight}
                      </div>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="carousel-footer">
                    <span>@brendacostacp</span>
                    {currentSlide < activeCarousel.slides.length - 1 && <span>Deslize →</span>}
                  </div>

                  {/* Swipe Indicator */}
                  {currentSlide < activeCarousel.slides.length - 1 && (
                    <div className="swipe-indicator font-sans">
                      Deslize <ArrowRight size={24} />
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
