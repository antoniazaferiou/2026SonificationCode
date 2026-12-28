const Max = require('max-api');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Helper: Normalize Max paths for Node.js on both macOS and Windows
function normalizeMaxPath(maxPath) {
    if (!maxPath || typeof maxPath !== 'string') return '';
    
    // 1. Strip legacy macOS volume prefix (e.g., "Macintosh HD:/Users/..." -> "/Users/...")
    let clean = maxPath.replace(/^[^\/\\]+:\//, '/');
    
    // 2. Restore Windows drive letter if stripped above (e.g., if it was "C:/Users/...")
    if (/^[a-zA-Z]:\//.test(maxPath)) {
        clean = maxPath;
    }
    
    return path.normalize(clean);
}

// Helper: Format paths back for Max (forward slashes)
function toMaxPath(sysPath) {
    return sysPath.replace(/\\/g, '/');
}

// 1. getpaths <documents | trash>
Max.addHandler('getpaths', (target) => {
    const home = os.homedir();
    const isWin = process.platform === 'win32';

    if (target === 'documents') {
        const docsPath = path.join(home, 'Documents');
        Max.outlet('documents', toMaxPath(docsPath));
    } 
    else if (target === 'trash') {
        if (isWin) {
            // Windows Recycle Bin is virtual ($Recycle.Bin); standard fallback is Temp
            Max.outlet('trash', toMaxPath(os.tmpdir()));
        } else {
            Max.outlet('trash', toMaxPath(path.join(home, '.Trash')));
        }
    }
});

// 2. mkdir <path>
Max.addHandler('mkdir', (dirPath) => {
    try {
        const target = normalizeMaxPath(dirPath);
        fs.mkdirSync(target, { recursive: true });
        Max.outlet('mkdir', toMaxPath(target)); // Goes to Left Outlet
        Max.outlet('status', 'done');            // Goes to Right Outlet
    } catch (err) {
        Max.post(`mkdir error: ${err.message}`, Max.POST_LEVELS.ERROR);
        Max.outlet('status', 'error', err.message);
    }
});

// 3. rename <oldFullPath> <destFolderPath> <newFileName>
Max.addHandler('rename', (oldFullPath, destFolder, newName) => {
    try {
        const src = normalizeMaxPath(oldFullPath);
        const dir = normalizeMaxPath(destFolder);
        const dest = path.join(dir, String(newName));
        
        fs.renameSync(src, dest);
        Max.outlet('rename', toMaxPath(dest));
        Max.outlet('status', 'done');
    } catch (err) {
        Max.post(`rename error: ${err.message}`, Max.POST_LEVELS.ERROR);
        Max.outlet('status', 'error', err.message);
    }
});

// 4. move <sourcePath> <destPath>
// Note: destPath can be a full target file path OR an existing destination folder
Max.addHandler('move', (srcPath, destPath) => {
    try {
        const src = normalizeMaxPath(srcPath);
        let dest = normalizeMaxPath(destPath);

        // If dest is an existing directory, append the original filename
        if (fs.existsSync(dest) && fs.statSync(dest).isDirectory()) {
            dest = path.join(dest, path.basename(src));
        }

        // Copy + unlink works across different drives/volumes where renameSync fails
        fs.cpSync(src, dest, { recursive: true });
        fs.rmSync(src, { recursive: true, force: true });
        Max.outlet('move', toMaxPath(dest));
        Max.outlet('status', 'done');            // Goes to Right Outlet
    } catch (err) {
        Max.post(`move error: ${err.message}`, Max.POST_LEVELS.ERROR);
        Max.outlet('status', 'error', err.message);
    }
});

// 5. delete <targetPath>
Max.addHandler('delete', (targetPath) => {
    try {
        const target = normalizeMaxPath(targetPath);
        fs.rmSync(target, { recursive: true, force: true });
        Max.outlet('delete', toMaxPath(target));
        Max.outlet('status', 'done');            // Goes to Right Outlet
    } catch (err) {
        Max.post(`delete error: ${err.message}`, Max.POST_LEVELS.ERROR);
        Max.outlet('status', 'error', err.message);
    }
});
