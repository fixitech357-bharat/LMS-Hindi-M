import React, { useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Award, Download, ShieldCheck } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

interface CertificateGeneratorProps {
  watchPercent?: number;
  quizScore?: number;
  courseId?: string;
}

export const CertificateGenerator: React.FC<CertificateGeneratorProps> = ({ watchPercent = 0, quizScore = 0, courseId }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const qrRef = useRef<HTMLCanvasElement>(null);
  
  const isEligible = watchPercent >= 90 && quizScore > 0;

  
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return { name: 'Aarav Kumar', memberId: 'QHL-M-12345' };
    }
  })();
  const memberId = user.memberId || 'QHL-M-00000';
  const certId = `CERT-HINDI-${courseId ? courseId.substring(0, 4).toUpperCase() : 'L1'}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  const verificationUrl = `${window.location.origin}/certificate/${certId}`;


  const drawCertificate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background border & fill
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 800, 550);
    
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 15;
    ctx.strokeRect(20, 20, 760, 510);
    
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 4;
    ctx.strokeRect(35, 35, 730, 480);

    // Decorative corners
    ctx.fillRect(35, 35, 20, 20);
    ctx.fillRect(745, 35, 20, 20);
    ctx.fillRect(35, 495, 20, 20);
    ctx.fillRect(745, 495, 20, 20);

    // Academy Shield Emblem (Logo placeholder)
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(400, 45);
    ctx.lineTo(415, 55);
    ctx.lineTo(415, 75);
    ctx.lineTo(400, 85);
    ctx.lineTo(385, 75);
    ctx.lineTo(385, 55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 9px Inter, sans-serif';
    ctx.fillText('Q', 400, 68);

    // Academy Header
    ctx.font = 'bold 22px Outfit, Inter, sans-serif';
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'center';
    ctx.fillText('QUICK HINDI LEARNING ACADEMY', 400, 115);

    ctx.font = 'italic 13px Inter, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('This academic credentials certificate is proudly awarded to', 400, 155);

    // Student Name
    ctx.font = 'bold 26px Outfit, Inter, sans-serif';
    ctx.fillStyle = '#f97316';
    ctx.fillText((user.name || 'Aarav Kumar').toUpperCase(), 400, 210);

    ctx.font = 'italic 13px Inter, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('for successfully completing the curriculum course modules of', 400, 255);

    // Course title
    ctx.font = 'bold 18px Outfit, Inter, sans-serif';
    ctx.fillStyle = '#1e3a8a';
    ctx.fillText('HINDI FOR BEGINNERS (LEVEL 1)', 400, 295);

    ctx.font = '11px Inter, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Demonstrating mastery of Hindi syllables, conversational greetings, and pronoun structures.', 400, 335);

    // Certificate ID, Member ID & Date
    const todayStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`Certificate ID: ${certId}`, 400, 370);
    ctx.fillText(`Member ID: ${memberId}`, 400, 390);
    ctx.fillText(`Completion Date: ${todayStr}`, 400, 410);

    // Draw Verification QR Code
    const qrSize = 64;
    const qrX = 368;
    const qrY = 425;
    
    if (qrRef.current) {
      ctx.drawImage(qrRef.current, qrX, qrY, qrSize, qrSize);
    }

    // Signature lines
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(80, 480);
    ctx.lineTo(250, 480);
    ctx.moveTo(550, 480);
    ctx.lineTo(720, 480);
    ctx.stroke();

    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('Tutor Ramesh Kumar', 165, 498);
    ctx.fillText('Academic Director Veera', 635, 498);

    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Instructor Signature', 165, 513);
    ctx.fillText('Authorized Signature', 635, 513);
  };

  useEffect(() => {
    // Wait for QR code canvas to be rendered
    setTimeout(drawCertificate, 100);
  }, [courseId, watchPercent, quizScore]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `Hindi_Completion_Certificate_${user.name || 'Student'}.png`;
    a.click();
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <Award className="h-10 w-10 text-orange-500 mx-auto animate-bounce" />
        <h3 className="font-bold text-sm text-slate-800">Your Completion Certificate</h3>
        <p className="text-xs text-slate-500">Congratulations! You have unlocked your academic certificate.</p>
      </div>

      <div className="hidden">
        <QRCodeCanvas ref={qrRef} value={verificationUrl} size={100} />
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden shadow-inner max-w-full overflow-x-auto flex justify-center bg-slate-50 p-4">
        <canvas 
          ref={canvasRef} 
          width={800} 
          height={550} 
          className="border border-slate-300 rounded shadow-md shrink-0 bg-white"
        />
      </div>

      {isEligible ? (
        <div className="flex justify-center gap-2">
          <Button onClick={handleDownload} className="bg-orange-600 hover:bg-orange-700 text-xs py-2 px-4 h-auto gap-1.5">
            <Download className="h-4 w-4" /> Download Certificate PNG
          </Button>
          <Button onClick={() => window.print()} variant="outline" className="text-xs h-9 gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> Verify Academic Log
          </Button>
        </div>
      ) : (
        <div className="text-center p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-200">
          Complete 90% watch time and pass the quiz to enable certificate download. (Current: {watchPercent}% / Score: {quizScore})
        </div>
      )}
    </div>
  );
};
