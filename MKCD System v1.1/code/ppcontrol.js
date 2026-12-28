autowatch = 0
outlets = 3
inlets = 1

/*
Out 1: Plugin
Out 2: Preset
Out 3: Messages
*/

setinletassist(0, "Functions in")

var d = new Dict("pluginPresets")

var curPlugin = "";
var curPluginName = "";
var pluginPath = "";
var itemPath = "";
var vstpath = "";

function load() {
	if(d.contains("plugins::0")) {
		outlet(0,"menu","update");
		recallPlugin(0);
	}
}

function addPlugin(path) {
    try {
        var prevPlugin = parseInt(curPlugin);
		if(!prevPlugin && prevPlugin !== 0) prevPlugin = -1;
		post(prevPlugin);
        newPlugin = dictGet("items").length.toString();
        newPluginName = conformName(path,0);
        newPluginPath = "plugins::" + newPlugin;
        newVstpath = path;

        var {plugins} = JSON.parse(d.stringify());
        Object.keys(plugins).forEach(function (id) {
            if(
                plugins[id]["vstpath"] === newVstpath ||
                plugins[id]["name"] === newPluginName
            ) {
                throw "Cannot add same plugin twice.";
            }
        })

        newPluginEntry = {
            name: newPluginName,
            items: ["No Preset"],
            vstpath: newVstpath,
            presets: {}
        }

        var sub = new Dict();
        sub.parse(JSON.stringify(newPluginEntry));
        d.replace(newPluginPath,sub);

        d.append("items",newPluginName);

        outlet(0,"menu","update"); // update plugin menu
        if(prevPlugin !== -1) outlet(0,"menu","get",prevPlugin) // if exists, set to last plugin
        else recallPlugin(parseInt(newPlugin)) // else, recall new plugin
		saveToDisk();
    } catch(e) {
		error(e);
    }
}

// deletePlugin

function recallPlugin(plgNum) {
    curPlugin = plgNum.toString();
    pluginPath = "plugins::" + curPlugin;
    curPluginName = d.get(pluginPath + "::name"); 
	itemPath = pluginPath + "::items";
    vstpath = d.get(pluginPath + "::vstpath");
    pluginLoad(0);
}

/* Preset Functions */

function savePresetHelper(setName) {
	if(setName.toLowerCase() === "no preset") {
		return;
	}
	if(!curPlugin) {
		return alert("No plugin selected");
	}
	setName = setName.trim();
	var fileName = curPlugin + "+" + conformName(curPluginName,1) + "~" + setName + ".fxp"
	d.replace(pluginPath + "::presets::" + setName, fileName)
	var preNum = dictGet(itemPath).indexOf(setName) // using dictGet for Max 8
	if(preNum === -1) {
		d.append(pluginPath + "::items", setName)
		preNum = dictGet(itemPath).length - 1 // using dictGet for Max 8
	}
	outlet(1,"menu","update",pluginPath) // update pre menu
	outlet(1,"save",fileName) // write fxp  
	outlet(1,"menu","get",preNum,setName) // set menu to new pre 
	//outlet(2,"Done!")
	saveToDisk();
}

function savePreset(setName) {
	savePresetHelper(setName)
	alert("Preset Saved Successfully",{
			then: "ext",
			ext: {
				destination: "pre",
				action: "change-good"
			}
		});
}

function renamePreset(oldName, newName) {
	try {
		if(!oldName || parseInt(oldName) === 0) {
			throw "No preset to rename";
		} else if(!newName) {
			throw "Please supply a new name for preset to rename."
		}
		if(oldName.toLowerCase() === "no preset") {
			throw "No preset selected";
		} else if(newName.toLowerCase() === "no preset") {
			throw "Cannot name preset 'no preset'";
		} else if(oldName === newName) {
			savePresetHelper(oldName);
			return;
		}
		if(!curPlugin) {
			alert("No plugin selected");
		}
		oldName = oldName.trim();
		newName = newName.trim();
		var presetList = dictGet(itemPath) // using dictGet for Max 8
		var oldIdx = presetList.indexOf(oldName);
		if(oldIdx === -1) throw "Preset '"+oldName+"' does not exist.";
		var oldFile = d.get(pluginPath+"::presets::"+oldName);
		presetList.splice(oldIdx,1);
		d.set(itemPath,presetList);
		d.remove(pluginPath+"::presets::"+oldName);
		savePresetHelper(newName);
		outlet(1, "rm",oldFile);
		alert("Preset Renamed Successfully",{
			then: "ext",
			ext: {
				destination: "pre",
				action: "change-good"
			}
		});
		saveToDisk();
	} catch(e) {
		error(e);
	}
}

function removePreset(preName,preNum) {
	return;
	if(preName.toLowerCase() === "no preset") {
		return alert("No preset selected");
	}
	if(!curPlugin) {
		return error("No plugin selected");
	}
	var fileName = d.get(curPlugin + "::" + preName) 
	d.remove(curPlugin + "::" + preName)
	var items = dictGet(itemPath) // using dictGet for Max 8
	items.splice(preNum,1)
	d.set(itemPath,items)
	outlet(1, "rm" + " " + fileName)
	outlet(0,"get " + curPlugin)
	saveToDisk();
}

function recallPreset(preNum) {
    try {
        preNum = preNum || 0;
        if(preNum === 0) {
            return;
        }
        var presets = dictGet(itemPath); // using dictGet for Max 8
		post(presets);
		post(presets.length);
        if(preNum >= presets.length) {
            throw "Preset out of range."
        }
        var presetName = presets[preNum]
        var presetFile = d.get(pluginPath+"::presets::"+presetName);
        
        outlet(1,"recall",presetFile) // recall preset file
        //outlet(2,"Done!")
    } catch(e) {
       error(e);
    }   
}

/* Other */

function setNewVoices(total, change) {
	if(change > 0 && curPlugin) {
		var start = total - change
		for(i = start + 1; i <= total; i++) {
			pluginLoad(i,1);
			outlet(0, "snv","target",i)
		}
	}
}

function initDict(confirm) {
	if(!confirm) {
		outlet(2,"confirm","Are you sure you want to clear all saved plugin+preset data?","then","initDict 1");
	}
	else {
		var init = {
			items: [],
			plugins: {}
		}
		d.parse(JSON.stringify(init));

		outlet(0,"menu","update"); // update plugin menu
		outlet(1,"menu","clear") // update preset menu
		curPlugin = "";
		curPluginName = "";
		pluginPath = "";
		itemPath = "";
		vstpath = "";	
		//clear vst
	}
	saveToDisk()
}

function setInfo(curplg, curpre) {
	outlet(0,"menu","get",curplg) // set plugin menu to current plugin
	//post("curpre:" + typeof curpre +"\n");
	curPlugin = curplg.toString();
	pluginPath = "plugins::"+curPlugin;
	curPluginName = d.get(pluginPath+"::name");
	itemPath = pluginPath+"::items";
	vstpath = d.get(pluginPath+"::vstpath");

	outlet(1,"menu","update",pluginPath) // update preset menu
	if(curpre !== "0") {	
		var curPreset = conformName(curpre, 0)
		curPreset = curPreset.split("~")[1]
		var preIndex = dictGet(itemPath).indexOf(curPreset)
		if(preIndex === -1) preIndex = 0
		outlet(1,"menu","get",preIndex,curPreset)
	}
}

/* Helpers */
function pluginLoad(target,blockUpd) {
	if(!blockUpd) blockUpd = 0;
	if(!blockUpd) outlet(1,"menu","update",pluginPath);
	outlet(1,"recall",0);
	outlet(0,"recall",target,vstpath,parseInt(curPlugin));
	
}

function conformName(str,replaceSpace) {
	var fileName = ""
	// is a path
	if(str.search("/") != -1) {
		const pathSplit = str.split("/")
		fileName = pathSplit[pathSplit.length-1]
	}
	else {
		fileName = str
	}
	// has an extension
	if(fileName.search(".") != -1) {
		const nameSplit = fileName.split(".")
		fileName = nameSplit[0]
	}
	if(replaceSpace === 1) {
		fileName = fileName.replace(/ /g, "_")
	}
	//outlet(1,fileName)
	return fileName
}

function error(e) {
	if(typeof e != 'string') {
		e = e.message;
		post(e.stack);
	}
	outlet(2,"error",e);
	return "error message sent.";
}

function alert(a,action) {
	var args = parseAction(action);
	outlet(2,"alert",a,args);
	return "alert message sent.";
}

function parseAction(action) {
	var args = [];
	if(action) {
		args.push("then",action.then);
		if(action.ext) {
			if(action.then !== "ext") {
				post("action.then must be 'ext' if ext object exists\n");
				return;
			}
			args.push(action.ext.destination,action.ext.action);
		}
	}
	return args;
}

function confirm(m,action) {
	outlet(2,"confirm",m,"then",action);
	return "confirmation prompt sent.";
}

function dictGet(path,type) {
	if(!type) type='arr';
	var data = d.get(path);
	if(type === 'arr') {
		if(!data) data = []
		else if(typeof data === 'string') data = [data];
	}
	return data
}

/* Debug Functions */

function setPluginName(str) {
	curPlugin = str;
	post(curPlugin)
}

function getPluginName() {
	outlet(1,curPlugin)
}

function dumpCurrents() {
	post("\nplugin: " + (curPlugin || "n/a") +
		"\npluginName: " + (curPluginName || "n/a") +
		"\npluginPath: " + (pluginPath || "n/a") +
		"\nitemPath: " + (itemPath || "n/a") + 
		"\nvstpath: " + (vstpath || "n/a") +
		"\n"
	);
}

function saveToDisk() {
	messnamed("saveGS","bang")
}

/* Legacy */

/*
function pluginPath(path) {
	curPlugin = conformName(path,1)
	vstpath = path
	pluginLoad(0)
}
*/

/*
function recallLast() {
	curPlugin = d.get("PLUGINS-GLOBAL::items")[d.get("PLUGINS-GLOBAL::curPlg")]
	pluginLoad(0)
}
*/

/*
function pluginLoad(target) {
	itemPath = curPlugin + "::items"
	if(d.contains(curPlugin) == 0) {
		const wrapped = ["No Preset"]
		d.replace(itemPath)
		d.set(itemPath,wrapped)
		d.append("PLUGINS-GLOBAL::items",curPlugin)
		outlet(0,"get PLUGINS-GLOBAL")
	}
	else {
		vstpath = d.get(curPlugin + "::vstpath")
	}
	d.set(curPlugin + "::vstpath", vstpath)
	outlet(0,"get " + curPlugin)
	outlet(1,"load " + target + " " + vstpath)
}
*/

