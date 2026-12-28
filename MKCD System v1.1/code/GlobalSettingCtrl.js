autowatch = 0;
outlets = 2;

var d = new Dict("GlobalSettings");

var VERSION = "1.1";

function load() {
	// send current version to preset
	outlet(0, "ver",VERSION)
	//d.set("version",VERSION)
	// load path
	loadDefaultPath()
				// if(d.get("io::defaultPath") === "") {
				// 	outlet(0, "path","0") // no path
				// }
				// else {
				// 	loadDefaultPath(""); // has path
				// }
	// set i/o menus
	outlet(0,"get","io")
	// get current maximum input
	outlet(0, "get","io::max")
	// get number of data points
	var dps = d.get("io::datas::count")
	// get number of modules
	var mods = d.get("mods::count")
	// set dp and mod count
	outlet(0,"dp",dps);
	outlet(0,"mod",mods);
	// force each dp to remember details + set priority
	for(i = 1; i <= dps; i++) {
		var curDp = "dp" + i
		/*
		outlet(0, curDp,"in1","pr","getpatchername")
		outlet(0, curDp,"in1","title",d.get("io::datas::" + curDp + "::name"))
		outlet(0, curDp,"in1",d.get("io::datas::" + curDp + "::in"))
		*/
		sendPriority(curDp);
	}
	// dump module names to v object in patcher
	dumpMods()
	// update each module
	var codeList = dictGet("mods::codes")
	for(i = 0; i < mods; i++) {
		var curCode = codeList[i]
		outlet(0, curCode,"in0","remember")
		/*
		var saved = d.get("mods::lastSaved::" + curCode)
		if(saved === 0) saved = "empty"
		outlet(0, curCode,"in1","open",saved)
		*/
		sendPriority(curCode);
	}
	var defaultPreset = d.get("defaultPreset");
	if(defaultPreset) {
		outlet(0, "opener","in0",defaultPreset);
		messnamed("saveAs",0)
	}
	// send OSC unpack args
	messnamed('OSC-args',d.get('io::OSC'))
}

// function fix() {

// }

function initGS(confirm) {
	return;
}

function getParentPatcher() {
	var p = this.patcher
	while(p.parentpatcher) {
		p = p.parentpatcher
	}
	return p;
}

function savePatch(bang) {
	if(!bang && bang !== 0) bang = 1;
	patch = getParentPatcher();
	post(patch.name);
	if(!bang) messnamed("bangState",0)
	patch.write();
}

function loadDefaultPath(newPath) {
	if(newPath === undefined) newPath = 0;

	if(newPath !== "" && newPath !== 0) {
		d.set("io::defaultPath", newPath)
	}

	var path = d.get("io::defaultPath")
	post(path + " p");

	if(path === "") {
		outlet(0, "path",0) // no set path
	}
	else {
		outlet(0, "path",path) // set path
	}
}

function removeDefaultPath() {
	d.set("io::defaultPath","")
	loadDefaultPath()
}

function createNewObject(name) {
	var isDp = /^dp\d+$/.test(name);
    var isMod = /^m\d+$/.test(name);
	post("creating object " + name);

	var position = {
		x:0,
		y:0,
	}
	var size = {
		x:0,
		y:0,
	}
	var presDiff = {
		x:39,
		y:147,
	}
	if(isMod) {
		size.x = 1497;
		size.y = 284;
		position.x = 69;
		var gap = 15;
		
		var modNum = parseInt(name.split('m')[1]);

		if(modNum !== 1) {
			var lastModName = "m"+(modNum-1);
			var lastMod = this.patcher.parentpatcher.getnamed(lastModName);
			if(!lastMod) return print("Couldn't add module: no current module named " + lastModName);
			position.y = lastMod.getboxattr("patching_rect")[1] + size.y + gap;
		} else {
			position.y = 546;
		}
		//var lastModName = "m"+d.get("mods::count");
		var a = this.patcher.parentpatcher.newdefault(
			0,0,"bpatcher",
			"single-module",
			"@varname",name,
			"@patching_rect",position.x,position.y,size.x,size.y,
			"@presentation", 1,
			"@presentation_rect",
				position.x-presDiff.x,
				position.y-presDiff.y,
				size.x,size.y
		)
	}
	else if(isDp) {
		size.x = 121;
		size.y = 171;
		position.y = 163;
		var gap = 13;
	
		var dpNum = parseInt(name.split('dp')[1]);

		if(modNum !== 1) {
			var lastDpName = "dp"+(dpNum-1);
			var lastDp = this.patcher.parentpatcher.getnamed(lastDpName);
			position.x = lastDp.getboxattr("patching_rect")[0] + size.x + gap;
		} else {
			position.x = 69;
		}

		//var lastDpName = "dp"+d.get("io::datas::count");
		
		var a = this.patcher.parentpatcher.newdefault(
			0,0,"bpatcher",
			"dp-temp",
			"@varname",name,
			"@patching_rect",position.x,position.y,size.x,size.y,
			"@presentation", 1,
			"@presentation_rect",
				position.x-presDiff.x,
				position.y-presDiff.y,
				size.x,size.y
		)
	}
}

// IO CTRLS

function changeOSC(args,offset) {
	args = args.split(" ")
	var outlets = args.length;
	var max = d.get('io::datas::count')

	if(offset > max) return;
	for(i=0; i<outlets; i++) {
		var a = args[i]
		if(!(/^[if]$/.test(a))) return;
	}

	var p = getParentPatcher()

	var oldObj = p.getnamed("OSC-unpack")
	if(oldObj) p.remove(oldObj)

	var unpack = p.newdefault(
		20, 100,
		'unpack', args
	)
	unpack.varname = "OSC-unpack"

	d.replace('io::OSC', args.join(" "))

	var oroute = p.getnamed("oroute")
	p.connect(oroute,0,unpack,0)

	for(i=0; i<outlets; i++) {
		var outlet = i+offset
		if(outlet > max || outlet > outlets-1) break;
		connectOSC(outlet,"dp"+(i+1))
	}
}

function connectOSC(outlet,dp) {
	args = d.get("io::OSC").split(" ")
	maxDp = d.get("io::datas::count")
	var maxOutlet = args.length-1

	if(outlet > maxOutlet || parseInt(dp.split("dp")[1]) > maxDp) return;

	var p = getParentPatcher()
	var unpack = p.getnamed('OSC-unpack')
	var dpObj = p.getnamed(dp)
	p.connect(unpack,outlet,dpObj,0)
	post("unpack "+outlet+" -> "+dp);
}

function addDp(newName) {
	var path = "io::datas"
	var dps = d.get(path + "::count")
	dps++;
	var newDp = "dp" + dps
			// d.replace(path + "::" + newDp + "::in",0)
			// d.replace(path + "::" + newDp + "::name",newName)
	// make object
	createNewObject(newDp) //outlet(0,"create",newDp)
	// increment count
	d.set(path + "::count", dps)
	// init new dp
	outlet(0,"upd","send","parent::" + newDp)
	outlet(0,"upd","pr","getpatchername")
	outlet(0,"upd","get","io")
	outlet(0,"upd","title",newName)
	//outlet(0,"upd","0")
	// disable used busses
	for(i = 1; i < dps-1; i++) {
		//var curDpIn = d.get("io::datas::dp" + i + "::in")
		/*
		if(curDpIn != 0) {
			var msg = ["enableitem",curDpIn,"0"] 
			outlet(0,"upd",msg)
		}
		*/
		outlet(0, "upd","send","parent::dp"+i+"::resend");
		outlet(0, "upd","in0","bang");
	}
	outlet(0, "upd","send","parent::manuals")
	outlet(0, "upd","in0","bang")
	outlet(0, "msg","dp",d.get("io::datas::count"));
	savePatch(0)
	//messnamed("saveGS","bang")
}

function delDp() {
	var path = "io::datas::"
	var dps = d.get(path + "count")
	if(dps <= 1) return post("Must have at least 1 Data Point");	
	var lastDp = "dp" + dps
	var lastIn = d.get(path + lastDp + "::in")
	if(lastIn != 0) outlet(0,"free " + lastIn)
	d.remove(path + lastDp)
	d.set(path + "count",--dps)
	outlet(0,"del",lastDp)
	outlet(0, "msg","dp",d.get("io::datas::count"));
	savePatch(0)
	//messnamed("saveGS","bang")
}

// function setDpIn(inp, dp) {
// 	if(dp != "s") {
// 		d.replace("io::datas::" + dp + "::in", inp)
// 	}
// }

// function setDpName(dataName, dp) {
// 	if(dp != "s") {
// 		d.replace("io::datas::" + dp + "::name", dataName)
// 	}
// }

function getLastDp() {
	var dps = d.get("io::datas::count")
	if(dps < 1) return
	var lastDp = "io::datas::dp" + dps
	var dpTitle = d.get(lastDp + "::name")
	outlet(0, "lastdp",dpTitle)
}

function manageMax(mode) {
	var items = dictGet("io::items")
	maxIns = d.get("io::max")
	if(mode === 0) {
		if(maxIns != 1) {
			outlet(0,"delete",maxIns)
			maxins = --maxIns
			outlet(0,"max",maxIns)
			items.pop()	
		}
	}
	else if(mode === 1) {
		maxIns = ++maxIns
		items[items.length] = maxIns
		outlet(0,"append",maxIns)
		outlet(0,"max",maxIns)
	}
	d.set("io::max",maxIns)
	d.set("io::items",items)
}

// MODULE CTRLS

function newMod() {
	var modCount = d.get("mods::count");
	const codeList = "mods::codes";
	// increment mod count
	modCount++;
	const newCode = "m"+modCount;
	// create new obj
	createNewObject(newCode);
	// remember
	outlet(0, newCode);			
	// update dict
	d.set("mods::count",modCount);
	d.append(codeList,newCode);
		//d.replace("mods::lastSaved::" + newCode, "")
	// update menu
	outlet(0, "menu",newCode+"::input");
	// increment pattr count
	outlet(0, "msg","mod",d.get("mods::count"));
	// update new mod priority
	sendPriority(newCode,1);
	// send message
	outlet(1, "complete");
	// resave JSON
	savePatch(0)
	//messnamed("saveGS","bang")
}

function removeMod(target) {
	// get count and code arr
	var modCount = d.get("mods::count");
	const codeList = d.get("mods::codes");
	if(modCount <= 1) return;
	// if empty, remove last added mod
	//post(!target);
	if(!target) {
		target = 'm'+modCount;
	}
	// get index of mod in arr
	var idx = codeList.indexOf(target);
	if(idx === -1) return;
	// remove from arr
	codeList.splice(idx,1);
	d.set("mods::codes",codeList)
	// remove data
		//var targetData = "mods::lastSaved::" + target
		//d.remove(targetData);
	// decrement count
	d.set("mods::count",--modCount);
	// decrement pattr count
	outlet(0, "msg","mod",d.get("mods::count"));
	// output removed code
	outlet(0,target);
	// resave JSON
	savePatch(0)
	//messnamed("saveGS","bang")
}

/*
function setSaved(mod, path) {
	var modLastSaved = "mods::lastSaved::" + mod
	d.set(modLastSaved, path);
}
*/

function dumpMods() {
	outlet(0,"dump",d.get("mods::codes"))
}

function sendPriority(target,msg) {
	if(!msg) msg = 0
	args = ["plm","in0","applyPrioritySettings",target];
	if(msg) args.splice(0,0,"msg");
	outlet(0, args) // priority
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

// DEP //
/*
function setModName(newModName,oldModName) {
	var modCount = d.get("mods::count")
	const codeList = "mods::codes"
	var newData = ""
	//post(oldModName == "old")
	if(newModName === "s") {
		outlet(1, "ERROR: Invalid code entered, '" + newModName + "' cannot be used")
		return
	}
	else if(d.get(codeList).indexOf(newModName) != -1) {
		outlet(1, "ERROR: Invalid code entered, '" + newModName + "' is already in use.")
		return
	}
	if(oldModName === "old") {
		d.set("mods::count",++modCount)
	}
	else {
		post("has old")		
		var old = d.get(codeList).indexOf(oldModName)
		if(old === -1) {
			outlet(1,"ERROR: Previous code does not exist")
			return
		}
		newData = removeModName(oldModName,0)
	}
	d.append(codeList,newModName)
	d.replace("mods::lastSaved::" + newModName, newData)
	outlet(0, newModName)
	outlet(1, "complete")
}

function removeModName(target, decCount) {
	var modCount = d.get("mods::count")
	const codeList = d.get("mods::codes")
	
	var idx = codeList.indexOf(target)
	if(idx === -1) {
		return
	}
	if(decCount === 1) {
		d.set("mods::count",--modCount)
	}
	codeList.splice(idx,1)
	var targetData = "mods::lastSaved::" + target
	tempData = d.get(targetData)
	d.set("mods::codes",codeList)
	d.remove(targetData)
	return(tempData)
}
*/