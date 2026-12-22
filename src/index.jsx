import {declareIndexPlugin, WidgetLocation, PluginCommandMenuLocation} from '@remnote/plugin-sdk';
import {activate} from './activate.mjs';
declareIndexPlugin(plugin=>activate(plugin,WidgetLocation,PluginCommandMenuLocation.DocumentMenu),async()=>{});
