// 使用公开的 YouTube 解析 API
// 注意：这些 API 可能会失效，建议自行部署后端

// 方案1: 使用 ytcp API (稳定)
const API_BASE_URL = 'https://youtube-downloader-api-jwvu.onrender.com';

// 方案2: 使用 youtube-dl API
// const API_BASE_URL = 'https://youtube-dl-api.vercel.app';

// 获取视频信息
async function fetchVideoInfo() {
    const videoUrl = document.getElementById('videoUrl').value.trim();
    
    if (!videoUrl) {
        showError('请输入 YouTube 视频链接');
        return;
    }

    // 验证 URL 格式
    if (!isValidYouTubeUrl(videoUrl)) {
        showError('无效的 YouTube 链接，请检查后重试');
        return;
    }

    // 显示加载动画
    showLoading(true);
    hideError();
    hideVideoInfo();
    hideDownloadOptions();

    try {
        // 提取视频 ID
        const videoId = extractVideoId(videoUrl);
        
        // 获取视频详细信息
        const videoData = await fetchVideoDetails(videoId);
        
        // 显示视频信息
        displayVideoInfo(videoData);
        
        // 获取下载格式
        await fetchDownloadFormats(videoUrl, videoId);
        
    } catch (error) {
        console.error('Error:', error);
        showError('获取视频信息失败：' + error.message + '\n\n建议使用方案2（见下方提示）');
    } finally {
        showLoading(false);
    }
}

// 提取 YouTube 视频 ID
function extractVideoId(url) {
    const patterns = [
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([\w-]+)/,
        /(?:https?:\/\/)?youtu\.be\/([\w-]+)/,
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/shorts\/([\w-]+)/
    ];
    
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) return match[1];
    }
    
    throw new Error('无法解析视频 ID');
}

// 获取视频详细信息
async function fetchVideoDetails(videoId) {
    // 使用 YouTube 的 oEmbed API 获取基本信息
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    
    const response = await fetch(oembedUrl);
    
    if (!response.ok) {
        throw new Error('视频不存在或无法访问');
    }
    
    const data = await response.json();
    
    return {
        id: videoId,
        title: data.title,
        author: data.author_name,
        thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        duration: 0 // oEmbed 不提供时长，需要其他 API
    };
}

// 获取下载格式
async function fetchDownloadFormats(videoUrl, videoId) {
    try {
        // 方案A: 使用 ytcp API
        const apiUrl = `${API_BASE_URL}/api/download?url=${encodeURIComponent(videoUrl)}`;
        
        const response = await fetch(apiUrl);
        
        if (response.ok) {
            const data = await response.json();
            displayDownloadFormatsFromAPI(data, videoId);
            return;
        }
        
        // 如果 API 失效，显示手动下载提示
        showManualDownloadOptions(videoId);
        
    } catch (error) {
        console.error('API Error:', error);
        // API 失效时，显示替代方案
        showManualDownloadOptions(videoId);
    }
}

// 从 API 响应显示下载格式
function displayDownloadFormatsFromAPI(data, videoId) {
    const formats = [];
    
    // 解析 API 返回的格式
    if (data.formats && Array.isArray(data.formats)) {
        data.formats.forEach(format => {
            formats.push({
                quality: format.quality || 'Unknown',
                ext: format.ext || 'mp4',
                size: format.filesize ? formatFileSize(format.filesize) : '未知',
                type: format.hasVideo ? 'video' : 'audio',
                url: format.url,
                filename: `${videoId}_${format.quality}.${format.ext}`
            });
        });
    }
    
    displayDownloadFormats(formats);
}

// 显示手动下载选项（当 API 不可用时）
function showManualDownloadOptions(videoId) {
    const downloadOptions = document.getElementById('downloadOptions');
    const formatList = document.getElementById('formatList');

    formatList.innerHTML = '';

    // 提供替代下载方案
    const alternatives = [
        {
            name: '方案1: 使用 online-youtube-downloader',
            url: `https://online-youtube-downloader.com/watch?v=${videoId}`,
            desc: '第三方下载网站'
        },
        {
            name: '方案2: 使用 yt1s.com',
            url: `https://yt1s.com/en/youtube/${videoId}`,
            desc: '支持多种格式'
        },
        {
            name: '方案3: 使用 savefrom.net',
            url: `https://en.savefrom.net/#url=https://www.youtube.com/watch?v=${videoId}`,
            desc: '老牌下载网站'
        },
        {
            name: '方案4: 部署自己的后端 (推荐)',
            url: 'https://github.com/your-repo/youtube-downloader-backend',
            desc: '查看部署教程'
        }
    ];

    alternatives.forEach(alt => {
        const formatItem = document.createElement('div');
        formatItem.className = 'format-item';
        
        formatItem.innerHTML = `
            <div class="format-info">
                <div class="format-name">${alt.name}</div>
                <div class="format-details">${alt.desc}</div>
            </div>
            <button class="download-btn" onclick="window.open('${alt.url}', '_blank')">
                访问
            </button>
        `;
        
        formatList.appendChild(formatItem);
    });

    downloadOptions.classList.remove('hidden');
}

// 显示下载格式
function displayDownloadFormats(formats) {
    const downloadOptions = document.getElementById('downloadOptions');
    const formatList = document.getElementById('formatList');

    formatList.innerHTML = '';

    if (!formats || formats.length === 0) {
        showManualDownloadOptions(extractVideoId(document.getElementById('videoUrl').value));
        return;
    }

    // 按质量排序（高清优先）
    const qualityOrder = { '4K': 4, '1080p': 3, '720p': 2, '480p': 1, '360p': 0 };
    formats.sort((a, b) => {
        return (qualityOrder[b.quality] || 0) - (qualityOrder[a.quality] || 0);
    });

    formats.forEach(format => {
        const formatItem = document.createElement('div');
        formatItem.className = 'format-item';
        
        formatItem.innerHTML = `
            <div class="format-info">
                <div class="format-name">${format.quality} - ${format.ext}</div>
                <div class="format-details">大小：${format.size || '未知'} | 类型：${format.type}</div>
            </div>
            <button class="download-btn" onclick="downloadVideo('${format.url}', '${format.filename}')">
                下载
            </button>
        `;
        
        formatList.appendChild(formatItem);
    });

    downloadOptions.classList.remove('hidden');
}

// 下载视频
function downloadVideo(url, filename) {
    if (!url || url === 'undefined') {
        showError('下载链接无效，请尝试其他方案');
        return;
    }

    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'video.mp4';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 验证 YouTube URL
function isValidYouTubeUrl(url) {
    const patterns = [
        /https?:\/\/(www\.)?youtube\.com\/watch\?v=[\w-]+/,
        /https?:\/\/youtu\.be\/[\w-]+/,
        /https?:\/\/(www\.)?youtube\.com\/shorts\/[\w-]+/
    ];
    
    return patterns.some(pattern => pattern.test(url));
}

// 显示/隐藏加载动画
function showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
        loading.classList.remove('hidden');
    } else {
        loading.classList.add('hidden');
    }
}

// 显示视频信息
function displayVideoInfo(data) {
    const videoInfo = document.getElementById('videoInfo');
    const thumbnail = document.getElementById('thumbnail');
    const videoTitle = document.getElementById('videoTitle');
    const videoAuthor = document.getElementById('videoAuthor');
    const videoDuration = document.getElementById('videoDuration');

    thumbnail.src = data.thumbnail;
    thumbnail.onerror = function() {
        this.src = `https://img.youtube.com/vi/${data.id}/hqdefault.jpg`;
    };
    videoTitle.textContent = data.title;
    videoAuthor.textContent = '作者：' + data.author;
    videoDuration.textContent = '时长：' + (data.duration ? formatDuration(data.duration) : '未知');

    videoInfo.classList.remove('hidden');
}

// 隐藏视频信息
function hideVideoInfo() {
    document.getElementById('videoInfo').classList.add('hidden');
}

// 隐藏下载选项
function hideDownloadOptions() {
    document.getElementById('downloadOptions').classList.add('hidden');
}

// 显示错误信息
function showError(message) {
    const error = document.getElementById('error');
    error.innerHTML = message.replace(/\n/g, '<br>');
    error.classList.remove('hidden');
}

// 隐藏错误信息
function hideError() {
    document.getElementById('error').classList.add('hidden');
}

// 格式化时长
function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(1) + ' GB';
}

// 支持回车键触发
document.getElementById('videoUrl').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        fetchVideoInfo();
    }
});

// 页面加载完成后的提示
window.addEventListener('DOMContentLoaded', function() {
    console.log('YouTube 下载器已加载');
    console.log('提示：如果下载功能不可用，请考虑部署自己的后端 API');
});
