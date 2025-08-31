// Utility functions for handling image URLs in content

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export function fixImageUrls(htmlContent: string): string {
  if (!htmlContent) return htmlContent;
  
  let result = htmlContent;
  
  // Development: Replace localhost:3000 with localhost:4000
  if (API_BASE_URL.includes('localhost')) {
    result = result.replace(/localhost:3000/g, 'localhost:4000');
  }
  
  // Handle relative paths that start with /uploads
  result = result.replace(/src="\/uploads\//g, `src="${API_BASE_URL}/uploads/`);
  
  // Handle any remaining relative upload paths
  result = result.replace(/src="([^"]*epub-images[^"]*)"/g, `src="${API_BASE_URL}/uploads/$1"`);
  result = result.replace(/src="([^"]*covers[^"]*)"/g, `src="${API_BASE_URL}/uploads/$1"`);
  
  return result;
}

export function getImageUrl(imagePath: string): string {
  if (!imagePath) return '';
  
  // If it's already a full URL, return as is
  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  // If it starts with /uploads, prepend the API base URL
  if (imagePath.startsWith('/uploads')) {
    return `${API_BASE_URL}${imagePath}`;
  }
  
  // Otherwise, assume it's a relative path
  return `${API_BASE_URL}/uploads/${imagePath.replace(/^\/+/, '')}`;
}