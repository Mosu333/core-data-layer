import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Community, CommunityDocument } from './schemas/community.schema';
import {
  MemberRole,
  Membership,
  MembershipDocument,
} from './schemas/membership.schema';
import { CreateCommunityDto } from './dto/create-community.dto';
import { UsersService } from '../users/users.service';
import { rethrowDuplicate } from '../common/duplicate';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class CommunitiesService {
  constructor(
    @InjectModel(Community.name) private communityModel: Model<CommunityDocument>,
    @InjectModel(Membership.name) private membershipModel: Model<MembershipDocument>,
    private usersService: UsersService,
  ) {}

  async create(dto: CreateCommunityDto) {
    // 404 if the acting user does not exist
    await this.usersService.findOne(dto.userId);

    let community: CommunityDocument;
    try {
      community = await this.communityModel.create({
        name: dto.name,
        type: dto.type,
        slug: slugify(dto.name),
      });
    } catch (error) {
      rethrowDuplicate(error);
    }

    // The creator becomes the admin
    await this.membershipModel.create({
      userId: dto.userId,
      communityId: community._id,
      role: MemberRole.ADMIN,
    });

    return community;
  }

  async findOne(id: string) {
    const community = await this.communityModel.findById(id);
    if (!community) throw new NotFoundException('Community not found');
    return community;
  }

  async addMember(communityId: string, userId: string) {
    await this.findOne(communityId);
    await this.usersService.findOne(userId);

    try {
      return await this.membershipModel.create({
        userId,
        communityId,
        role: MemberRole.MEMBER,
      });
    } catch (error) {
      rethrowDuplicate(error);
    }
  }
}
