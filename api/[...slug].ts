import { NextApiRequest, NextApiResponse } from 'next';
import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Method Validation
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { slug } = req.query;

    if (!slug || (Array.isArray(slug) && slug.length === 0)) {
      return res.status(400).json({ error: 'Missing request slug path' });
    }

    // Normalize slug input array to path
    const slugPath = Array.isArray(slug) ? slug.join('/') : slug;
    const targetPath = path.resolve(DATA_DIR, `${slugPath}.json`);

    // Prevent Path Traversal Attack
    if (!targetPath.startsWith(DATA_DIR)) {
      return res.status(403).json({ error: 'Access Denied: Invalid path request' });
    }

    // Async Non-blocking File Read
    const fileContent = await fs.readFile(targetPath, 'utf-8');
    const data = JSON.parse(fileContent);

    return res.status(200).json(data);
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return res.status(404).json({ error: 'Resource not found' });
    }
    return res.status(500).json({ error: 'Internal Server Error', message: error.message });
  }
}