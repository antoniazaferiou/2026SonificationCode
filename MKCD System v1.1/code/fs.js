const Max = require('max-api');
const fs = require('fs/promises');
const os = require('os');
const { copyFile } = require('fs');
//const path = require('path');

const docsPath = os.homedir() + "/Documents/MKCD System"

Max.addHandler("startup", async (project) => {
	const {DOCS_GS,PROJ_GS,DOCS_PP,PROJ_PP} = getPaths(project);
	const FOLDERS = [
		'Presets',
		'plg',
		'plg/_user',
		'Data',
	]
	if(!(await fileExist(docsPath))) {
		await fs.mkdir(docsPath)
	}
	for(f of FOLDERS) {
		let toCheck = `${docsPath}/${f}`
		if(!(await fileExist(toCheck))) {
			await fs.mkdir(toCheck);
		}
	}

	const outputPath = [docsPath]

	if(!(await fileExist(DOCS_GS))) {
		await fs.copyFile(PROJ_GS, DOCS_GS)
	} else {
		let jsonDocsGS
		let jsonProjGS

		let again = false;
		let count = 0;

		do {
			try {
				Max.post(DOCS_GS + "\n" + PROJ_GS)
				let rawDocsGS = await fs.readFile(DOCS_GS, 'utf8');
				let rawProjGS = await fs.readFile(PROJ_GS, 'utf8');

				jsonDocsGS = JSON.parse(rawDocsGS);
				jsonProjGS = JSON.parse(rawProjGS);
				
			} catch(e) {
				Max.post(`ERR COUNT: ${count}`);
				count++
				if(count >= 3) again = false;
				else again = true;
				if(!again) Max.post('!! Could not compare program versions !!');
			}
		} while(again)
	
		let docsVer = jsonDocsGS.version
		let projVer = jsonProjGS.version

		Max.post(`${docsVer} ${projVer}`)
		
		if(docsVer !== projVer) {

			async function newVersion() {
				jsonDocsGS.version = projVer;
				
				// use NewDefaults.json to add new settings
				const ndRaw = await safeRead(`${project}data/NewDefaults.json`,'utf8')
				Max.post(ndRaw);
				if(ndRaw) {
					const nd = JSON.parse(ndRaw)
					Object.keys(nd).forEach((path) => {
						let pathArr = path.split('.')
						let pos = jsonDocsGS
						let data = nd[path]
						pathArr.forEach((key,i) => {
							if(i < pathArr.length-1) {
								pos = pos[key]
							} else {
								pos[key] = data
							}
						})
					})
				}

				const updatedGS = JSON.stringify(jsonDocsGS,null,4)
				await fs.writeFile(DOCS_GS, updatedGS, 'utf8')
			}

			
			let docsVerArr = docsVer.split('.');
			let projVerArr = projVer.split('.');

			if(docsVerArr.length > projVerArr.length) {
				projVerArr = [...projVerArr, ...Array(docsVerArr.length - projVerArr.length).fill('0')]
			} else {
				docsVerArr = [...docsVerArr, ...Array(projVerArr.length - docsVerArr.length).fill('0')]
			}
			
			docsVerArr = docsVerArr.map(v => parseInt(v));
			projVerArr = projVerArr.map(v => parseInt(v));

			for(let i=0;i<docsVer.length;i++) {
				if(projVer[i] > docsVer[i]) {
					Max.post('newer')
					await newVersion();
					break;
				} else if(docsVer[i] > projVer[i]) {
					Max.post('older')
					await fs.copyFile(PROJ_GS,`${docsPath}/Data/GS.old.json`)
					outputPath.unshift('old')
					break;
				}
			}
		}
		if(outputPath[0] !== 'old') {
			const manualcopy = await fs.readFile(DOCS_GS)
			await fs.writeFile(PROJ_GS,manualcopy);
		}
	}
	if(!await fileExist(DOCS_PP)) {
		await fs.copyFile(PROJ_PP,DOCS_PP);
	}
	Max.outlet("path",docsPath)
	end(outputPath)
});

Max.addHandler("save", async (project,old) => {
	const {DOCS_GS,PROJ_GS,DOCS_PP,PROJ_PP} = getPaths(project,old);
	const GS_BUFF = await fs.readFile(DOCS_GS);
	const PP_BUFF = await fs.readFile(DOCS_PP);
	await fs.writeFile(PROJ_GS,GS_BUFF)
	await fs.writeFile(PROJ_PP,PP_BUFF)
	end("stop");
})

async function fileExist(path) {
	try {
		await fs.access(path)
		return true 
	} catch(e) {
		return false
	}
}

async function safeRead(path,type) {
	try {
		return await fs.readFile(path,type)
	} catch(e) {
		return undefined;
	}
}

function getPaths(project,old) {
	return {
		DOCS_GS: `${docsPath}/Data/${old ? 'GS.old.json' : 'GS.json'}`,
		PROJ_GS: `${project}data/GS.json`,
		DOCS_PP: `${docsPath}/Data/pluginPresets.json`,
		PROJ_PP: `${project}data/pluginPresets.json`,
	}
}

function end(str) {
	if(Array.isArray(str)) return Max.outlet(...str);
	Max.outlet(str)
}
