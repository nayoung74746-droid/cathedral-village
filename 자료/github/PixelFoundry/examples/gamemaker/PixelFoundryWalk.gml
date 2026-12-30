/// Desktop GameMaker 2.3+; put portable/ in Included Files.
/// Create: pack = new PixelFoundryPack(working_directory + "portable");
///         walker = new PixelFoundryWalker(pack, "field-botanist");
/// Step:   walker.advance(x - xprevious, y - yprevious); // after movement/collisions
/// Draw:   walker.draw_at(x, y);
/// Clean Up (owner of the shared pack only): pack.release();

function PixelFoundryPack(_folder) constructor {
    var _file = file_text_open_read(_folder + "/catalog.json");
    if (_file < 0) throw "Missing portable/catalog.json";
    var _text = "";
    while (!file_text_eof(_file)) {
        _text += file_text_read_string(_file);
        file_text_readln(_file);
    }
    file_text_close(_file);
    catalog = json_parse(_text);
    if (catalog.schema != "PixelFoundry portable 1") throw "Unsupported PixelFoundry catalog";
    pages = [];
    lookup = {};
    for (var _i = 0; _i < array_length(catalog.pages); ++_i) {
        var _page = catalog.pages[_i];
        var _sprite = sprite_add(_folder + "/" + _page.image, 1, false, false, 0, 0);
        if (!sprite_exists(_sprite)) {
            release();
            throw "Could not load " + _page.image;
        }
        array_push(pages, _sprite);
        for (var _j = 0; _j < array_length(_page.sprites); ++_j) {
            var _entry = _page.sprites[_j];
            variable_struct_set(lookup, _entry.key, { sprite: _sprite, rect: _entry.rect, pivot: _entry.pivot });
        }
    }

    static draw_key = function(_key, _x, _y) {
        var _entry = variable_struct_get(lookup, _key);
        if (is_undefined(_entry)) throw "Unknown sprite: " + _key;
        var _r = _entry.rect;
        draw_sprite_part_ext(_entry.sprite, 0, _r[0], _r[1], _r[2], _r[3],
            round(_x) - _entry.pivot[0], round(_y) - _entry.pivot[1], 1, 1, c_white, 1);
    };
    static release = function() {
        for (var _i = 0; _i < array_length(pages); ++_i) {
            if (sprite_exists(pages[_i])) sprite_delete(pages[_i]);
        }
        pages = [];
        lookup = {};
    };
}

function PixelFoundryWalker(_pack, _owner) constructor {
    pack = _pack;
    var _sheet = undefined;
    var _base = undefined;
    for (var _i = 0; _i < array_length(pack.catalog.walkSheets); ++_i) {
        var _candidate = pack.catalog.walkSheets[_i];
        if (_candidate.owner == _owner) _sheet = _candidate;
    }
    for (var _i = 0; _i < array_length(pack.catalog.assets); ++_i) {
        var _asset = pack.catalog.assets[_i];
        if (_asset.id == _owner) _base = _asset.image;
    }
    if (is_undefined(_sheet) || is_undefined(_base)) throw "Unknown walking character: " + _owner;
    if (array_length(_sheet.rows) != 8) throw "An eight-direction character is required";
    stride = _sheet.stridePixels;
    clip_frames = {};
    for (var _i = 0; _i < array_length(pack.catalog.clips); ++_i) {
        var _clip = pack.catalog.clips[_i];
        if (_clip.owner == _owner) variable_struct_set(clip_frames, _clip.name, _clip.frames);
    }
    base_key = _base;
    sample_key = base_key;
    facing_name = "s";
    distance_in_stride = 0;
    directions = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];

    static advance = function(_dx, _dy) {
        var _travel = point_distance(0, 0, _dx, _dy);
        if (_travel <= 0.00001) {
            sample_key = string_replace(base_key, "base.png", "facing/" + facing_name + ".png");
            return;
        }
        var _octant = (round(arctan2(_dy, _dx) * 4 / pi) + 8) mod 8;
        facing_name = directions[_octant];
        distance_in_stride = (distance_in_stride + _travel) mod stride;
        var _frames = variable_struct_get(clip_frames, "walk-" + facing_name);
        sample_key = _frames[floor(distance_in_stride / stride * array_length(_frames))];
    };
    static draw_at = function(_x, _y) {
        pack.draw_key(sample_key, _x, _y);
    };
}
