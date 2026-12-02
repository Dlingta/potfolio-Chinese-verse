import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUpRight, Check, Copy, Mail, QrCode, X } from 'lucide-react';
import { CONTACT_CONFIG } from '../data/aiLabData';
import { STUDIO_EASE } from './MotionPrimitives';
import { CjkText } from './CjkText';
import { assetUrl } from '../utils/assetUrl';

export function ContactPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`已复制${label}：${value}`);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast(`已复制${label}：${value}`);
    }
  };

  return (
    <div className="min-h-[calc(100vh-56px)] bg-[#E5E9EC] text-[#111315] flex flex-col justify-between monograph-grid-light">
      {/* 顶部卷首坐标栏 */}
      <div className="px-6 sm:px-10 lg:px-12 py-4 border-b border-[rgba(17,19,21,0.14)] bg-[#E5E9EC]/90 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 mono-label text-[#111315]">
          <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 animate-slow-breathe inline-block shrink-0" />
          <span>CONTACT // CALLING CARD</span>
        </div>
        <span className="mono-label text-[#4A5056] hidden sm:inline">
          SHANGHAI · UTC+8
        </span>
      </div>

      {/* 主体：单屏极简名片（零表单、零圆角、1px 网格） */}
      <div className="flex-1 flex flex-col justify-center px-6 sm:px-10 lg:px-14 py-14 sm:py-20">
        <div className="max-w-[1360px] mx-auto w-full space-y-14 sm:space-y-16">
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 lg:gap-12">
            <div className="space-y-6 max-w-4xl min-w-0">
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.16)] font-sans-sc text-[12px] text-[#111315]">
                <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30 shrink-0" />
                <span>
                  <CjkText text={`${CONTACT_CONFIG.city} · ${CONTACT_CONFIG.availability}`} minTailChars={5} />
                </span>
              </div>

              {/* 桌面端严格单行饱满呈现，极窄移动端语义均分两行，彻底消除孤字/孤标点 */}
              <h1 className="font-serif-sc font-extralight text-[32px] sm:text-[42px] lg:text-[50px] xl:text-[64px] leading-[1.18] tracking-[0.04em] text-[#111315]">
                <span className="hidden sm:inline whitespace-nowrap">
                  一起造点有意思的东西。
                </span>
                <span className="sm:hidden block">
                  <span className="block whitespace-nowrap">一起造点</span>
                  <span className="block whitespace-nowrap">有意思的东西。</span>
                </span>
              </h1>

              <p className="monograph-prose max-w-[640px] text-[#4A5056]">
                <CjkText
                  text="无论你正在寻找空间策略与落地负责人、筹备商业地标与品牌特展，还是想探讨空间设计与 AI 工具的跨界合作，直接通过以下任意方式联系我即可。"
                  minTailChars={5}
                />
              </p>
            </div>

            {/* 个人名片肖像展签切片 */}
            <div className="group/card-photo w-[144px] sm:w-[164px] shrink-0 bg-[#FFFFFF] border border-[rgba(17,19,21,0.18)] p-2">
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#CBD2D8]">
                <div className="w-full h-full scale-[1.2] origin-[50%_78%]">
                  <img
                    src={assetUrl(CONTACT_CONFIG.portraitImage)}
                    alt="李晨澍肖像"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[50%_45%] grayscale contrast-[1.06] group-hover/card-photo:grayscale-[20%] transition-all duration-500"
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-0 bottom-0 w-[3.5px] bg-[#32F2EC]/85 mix-blend-multiply"
                />
              </div>
              <div className="pt-2 flex items-center justify-between mono-label text-[9px] text-[#4A5056]">
                <span>LI CHENSHU</span>
                <span className="w-1.5 h-1.5 bg-[#32F2EC] border border-[#111315]/30" />
              </div>
            </div>
          </header>

          {/* 3 项零摩擦名片网格 */}
          <section className="grid grid-cols-1 md:grid-cols-3 border border-[rgba(17,19,21,0.18)] bg-[#EEF1F3] divide-y md:divide-y-0 md:divide-x divide-[rgba(17,19,21,0.16)]">
            {/* 01 · 邮箱 */}
            <div className="p-7 sm:p-9 flex flex-col justify-between gap-10 hover:bg-[#FFFFFF] transition-colors">
              <div className="space-y-3">
                <div className="flex items-center justify-between mono-label text-[10px] text-[#4A5056]">
                  <span className="inline-flex items-center gap-2">
                    <span className="px-1.5 py-0.5 bg-[#32F2EC] text-[#111315] font-medium">01</span>
                    <span>EMAIL · 邮箱</span>
                  </span>
                  <span>PRIMARY</span>
                </div>
                <div className="font-mono text-[16px] sm:text-[18px] text-[#111315] break-all pt-2">
                  {CONTACT_CONFIG.email}
                </div>
                <p className="monograph-prose text-[12px] text-[#4A5056]">
                  <CjkText text="适合发送项目简报、合作邀请或职位交流资料。" minTailChars={5} />
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-5 border-t border-[rgba(17,19,21,0.12)]">
                <button
                  type="button"
                  onClick={() => handleCopy(CONTACT_CONFIG.email, '邮箱地址')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.22)] hover:border-[#111315] hover:bg-[#E5E9EC] font-sans-sc text-[12px] text-[#111315] transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#111315]" />
                  <span>一键复制</span>
                </button>
                <a
                  href={`mailto:${CONTACT_CONFIG.email}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#32F2EC] hover:bg-[#111315] text-[#111315] hover:text-[#32F2EC] border border-[#111315] font-sans-sc text-[12px] font-normal transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>直接发信</span>
                </a>
              </div>
            </div>

            {/* 02 · 微信 */}
            <div className="p-7 sm:p-9 flex flex-col justify-between gap-10 hover:bg-[#FFFFFF] transition-colors">
              <div className="space-y-3">
                <div className="flex items-center justify-between mono-label text-[10px] text-[#4A5056]">
                  <span className="inline-flex items-center gap-2">
                    <span className="px-1.5 py-0.5 bg-[#111315] text-[#FFFFFF] font-medium">02</span>
                    <span>WECHAT · 微信</span>
                  </span>
                  <span>INSTANT</span>
                </div>
                <div className="font-mono text-[16px] sm:text-[18px] text-[#111315] pt-2">
                  {CONTACT_CONFIG.wechatId}
                </div>
                <p className="monograph-prose text-[12px] text-[#4A5056]">
                  <CjkText text="添加时请简单备注来意或机构名称，我会第一时间回复。" minTailChars={5} />
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-5 border-t border-[rgba(17,19,21,0.12)]">
                <button
                  type="button"
                  onClick={() => handleCopy(CONTACT_CONFIG.wechatId, '微信号')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.22)] hover:border-[#111315] hover:bg-[#32F2EC] font-sans-sc text-[12px] text-[#111315] transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#111315]" />
                  <span>复制微信号</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#EEF1F3] border border-[rgba(17,19,21,0.22)] hover:border-[#111315] hover:bg-[#FFFFFF] font-sans-sc text-[12px] text-[#111315] transition-colors cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>扫码添加</span>
                </button>
              </div>
            </div>

            {/* 03 · 领英 */}
            <div className="p-7 sm:p-9 flex flex-col justify-between gap-10 hover:bg-[#FFFFFF] transition-colors">
              <div className="space-y-3">
                <div className="flex items-center justify-between mono-label text-[10px] text-[#4A5056]">
                  <span className="inline-flex items-center gap-2">
                    <span className="px-1.5 py-0.5 bg-[#111315] text-[#FFFFFF] font-medium">03</span>
                    <span>LINKEDIN · 领英</span>
                  </span>
                  <span>ARCHIVE</span>
                </div>
                <div className="font-mono text-[16px] sm:text-[18px] text-[#111315] break-all pt-2">
                  {CONTACT_CONFIG.linkedinLabel}
                </div>
                <p className="monograph-prose text-[12px] text-[#4A5056]">
                  <CjkText text="查看完整跨国建筑与商业策展职业脉络与行业连接。" minTailChars={5} />
                </p>
              </div>

              <div className="pt-5 border-t border-[rgba(17,19,21,0.12)]">
                <a
                  href={CONTACT_CONFIG.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFFFF] border border-[rgba(17,19,21,0.22)] hover:border-[#111315] hover:bg-[#32F2EC] font-sans-sc text-[12px] text-[#111315] transition-colors"
                >
                  <span>访问领英主页</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* 复制成功极简展签提示 */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2, ease: STUDIO_EASE }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-5 py-3 bg-[#111315] border border-[#32F2EC] text-[12px] font-sans-sc text-[#FFFFFF] flex items-center gap-2.5"
          >
            <Check className="w-3.5 h-3.5 text-[#32F2EC] shrink-0" />
            <span className="whitespace-nowrap">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 微信二维码锐角展签弹窗 */}
      <AnimatePresence>
        {qrModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQrModalOpen(false)}
              className="absolute inset-0 bg-[#111315]/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-sm bg-[#FFFFFF] border border-[#111315] p-7 space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[rgba(17,19,21,0.14)] pb-4">
                <div className="mono-label text-[10.5px] text-[#111315] flex items-center gap-2">
                  <span className="w-2 h-2 bg-[#32F2EC] border border-[#111315]/30" />
                  <span>WECHAT QR · 扫码添加好友</span>
                </div>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(false)}
                  className="text-[#4A5056] hover:text-[#111315] cursor-pointer"
                  aria-label="关闭二维码窗口"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {CONTACT_CONFIG.wechatQrImage ? (
                <div className="aspect-square w-full overflow-hidden border border-[rgba(17,19,21,0.16)] bg-[#FFFFFF] p-3">
                  <img
                    src={assetUrl(CONTACT_CONFIG.wechatQrImage)}
                    alt="李晨澍微信二维码"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="relative aspect-square w-full border border-dashed border-[rgba(17,19,21,0.28)] bg-[#E5E9EC] monograph-grid-fine-light flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <span aria-hidden="true" className="absolute top-2.5 left-2.5 w-3 h-3 border-t-[1.5px] border-l-[1.5px] border-[#111315]" />
                  <span aria-hidden="true" className="absolute top-2.5 right-2.5 w-3 h-3 border-t-[1.5px] border-r-[1.5px] border-[#111315]" />
                  <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 w-3 h-3 border-b-[1.5px] border-l-[1.5px] border-[#111315]" />
                  <span aria-hidden="true" className="absolute bottom-2.5 right-2.5 w-3 h-3 border-b-[1.5px] border-r-[1.5px] border-[#111315]" />
                  <QrCode className="w-10 h-10 text-[#111315]/35" />
                  <div className="font-serif-sc font-light text-[17px] text-[#111315]">
                    微信二维码预留位
                  </div>
                  <p className="font-mono text-[10.5px] text-[#4A5056] leading-relaxed">
                    <CjkText text="在 src/data/aiLabData.ts 配置 wechatQrImage 即可替换为真实二维码图片。" />
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between text-[12px] font-mono text-[#4A5056] pt-2 border-t border-[rgba(17,19,21,0.12)]">
                <span className="text-[#111315]">ID: {CONTACT_CONFIG.wechatId}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(CONTACT_CONFIG.wechatId, '微信号')}
                  className="px-2.5 py-1 bg-[#32F2EC] text-[#111315] hover:bg-[#111315] hover:text-[#32F2EC] transition-colors cursor-pointer font-sans-sc text-[11px]"
                >
                  复制微信号
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
