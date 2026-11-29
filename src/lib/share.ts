const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches;

const download = (file: File) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const shareOrDownload = async (file: File) => {
  if (isTouchDevice() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (typeof e === 'object' && e !== null && 'name' in e && e.name === 'AbortError') return 'cancelled';
    }
  }
  download(file);
  return 'downloaded';
};
