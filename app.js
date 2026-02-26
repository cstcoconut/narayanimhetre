let dirTree = null;
let currentFile = null;

document.getElementById('set-dir-btn').addEventListener('click', async () => {
    const dirPath = prompt('Enter directory path:', 'C:\\Users\\Swimmy\\Documents');
    
    if (!dirPath) return;

    try {
        console.log("Sending path:", dirPath);
        const res = await fetch('http://localhost:3000/pick-directory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dirPath })
        });
        const data = await res.json();
        
        if (data.success) {
            dirTree = data.tree;
            document.getElementById('current-path').textContent = `✓ ${data.path}`;
            renderTree();
        } else {
            alert('Error: ' + data.error);
        }
    } catch (e) {
        console.error("Error:", e);
        alert('Error: ' + e.message);
    }
});

function renderTree() {
    const container = document.getElementById('tree-container');
    container.innerHTML = '';
    renderTreeItems(dirTree, container, 'root');
}

function renderTreeItems(items, container, prefix) {
    items.forEach((item, index) => {
        const itemPath = `${prefix}.${index}`;
        const div = document.createElement('div');
        
        if (item.kind === 'directory') {
            const folderWrapper = document.createElement('div');
            
            const folderHeader = document.createElement('div');
            folderHeader.className = 'tree-item folder';
            folderHeader.innerHTML = `<span class="toggle">▶</span> 📁 ${item.name}`;
            
            const childrenDiv = document.createElement('div');
            childrenDiv.className = 'tree-children hidden';
            
            folderHeader.addEventListener('click', (e) => {
                e.stopPropagation();
                childrenDiv.classList.toggle('hidden');
                const toggle = folderHeader.querySelector('.toggle');
                toggle.textContent = childrenDiv.classList.contains('hidden') ? '▶' : '▼';
            });
            
            folderWrapper.appendChild(folderHeader);
            folderWrapper.appendChild(childrenDiv);
            container.appendChild(folderWrapper);
            
            if (item.children) {
                renderTreeItems(item.children, childrenDiv, itemPath);
            }
        } else {
            const fileDiv = document.createElement('div');
            fileDiv.className = 'tree-item file';
            fileDiv.textContent = `📄 ${item.name}`;

            fileDiv.addEventListener('click', (e) => {
                e.stopPropagation();
                document.querySelectorAll('.tree-item.file').forEach(el => el.classList.remove('selected'));
                fileDiv.classList.add('selected');
                currentFile = itemPath;
                document.getElementById('status').textContent = `Selected: ${itemPath}`;
                console.log("Selected file:", itemPath);
            });

            container.appendChild(fileDiv);
        }
    });
}

document.addEventListener('keydown', async (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault();
        
        if (!currentFile) {
            alert('No file selected');
            return;
        }

        try {
            console.log("Sending paste request for:", currentFile);
            const res = await fetch('http://localhost:3000/write-file', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ path: currentFile })
            });
            const data = await res.json();
            
            if (data.success) {
                document.getElementById('status').textContent = `✓ Pasted to ${currentFile}`;
                console.log("Success!");
            } else {
                document.getElementById('status').textContent = `✗ Error: ${data.error}`;
                console.error("Error:", data.error);
            }
        } catch (e) {
            document.getElementById('status').textContent = `✗ Error: ${e.message}`;
            console.error("Error:", e.message);
        }
    }
});